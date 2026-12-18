/**
 * Service Requests & Live Notifications Context (mobile-app)
 *
 * Loads and saves customer technician service requests (`services`) and user
 * notifications (`notifications`) via Firestore REST whenever a user logs in so
 * re-logging in with the same account restores all existing data.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { useAuth } from "@/context/AuthContext";
import {
  SAMPLE_NOTIFICATIONS,
  type SampleNotification,
} from "@/data/catalogData";
import {
  firestorePatchFieldsRest,
  firestoreRunEqualsQueryRest,
  firestoreSetDocRest,
} from "@/services/firestoreRestClient";

export type ServiceRequestStatus =
  | "Pending"
  | "Approved"
  | "Assigned"
  | "Technician Assigned"
  | "In Progress"
  | "Completed"
  | "Rejected"
  | "Cancelled";

export interface ServiceBookingRequest {
  id: string;
  requestNumber: string;
  customerName: string;
  phone: string;
  purifierModel: string;
  serviceType: string;
  preferredDate: string;
  serviceAddress: string;
  problemDescription: string;
  assignedTechnician?: string;
  adminRemarks?: string;
  status: ServiceRequestStatus;
  createdAtLabel: string;
}

export interface SubmitServiceInput {
  userId?: string;
  idToken?: string;
  customerName: string;
  phone: string;
  purifierModel: string;
  serviceType: string;
  preferredDate: string;
  serviceAddress: string;
  problemDescription: string;
}

interface ServiceContextValue {
  serviceRequests: ServiceBookingRequest[];
  notifications: SampleNotification[];
  unreadCount: number;
  isLoadingServices: boolean;
  refreshServicesAndNotifications: () => Promise<void>;
  submitServiceRequest: (input: SubmitServiceInput) => Promise<ServiceBookingRequest>;
  addNotification: (
    item: Omit<SampleNotification, "id" | "timestamp" | "isRead">
  ) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const ServiceContext = createContext<ServiceContextValue | undefined>(undefined);

function formatDateLabel(ms: number): string {
  const date = ms > 0 ? new Date(ms) : new Date();
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function normalizeNotificationType(raw: unknown): SampleNotification["type"] {
  const val = String(raw ?? "Order updates");
  if (
    val === "Order confirmation" ||
    val === "Order updates" ||
    val === "Service updates" ||
    val === "Promotional notifications"
  ) {
    return val;
  }
  return "Order updates";
}

export function ServiceProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const [serviceRequests, setServiceRequests] = useState<ServiceBookingRequest[]>([]);
  const [notifications, setNotifications] =
    useState<SampleNotification[]>(SAMPLE_NOTIFICATIONS);
  const [isLoadingServices, setIsLoadingServices] = useState(false);

  const refreshServicesAndNotifications = useCallback(async () => {
    if (!isAuthenticated || !user?.uid || !user?.idToken) {
      setServiceRequests([]);
      setNotifications(SAMPLE_NOTIFICATIONS);
      return;
    }

    setIsLoadingServices(true);
    try {
      const [serviceRows, userNotifRows, broadcastNotifRows] = await Promise.all([
        firestoreRunEqualsQueryRest("services", "userId", user.uid, user.idToken),
        firestoreRunEqualsQueryRest("notifications", "userId", user.uid, user.idToken),
        firestoreRunEqualsQueryRest("notifications", "userId", "all", user.idToken),
      ]);

      const loadedServices: ServiceBookingRequest[] = serviceRows.map((row) => {
        const d = row.data;
        return {
          id: row.id,
          requestNumber: String(d.requestNumber ?? row.id.slice(0, 8)),
          customerName: String(d.customerName ?? user.fullName ?? ""),
          phone: String(d.phone ?? user.phone ?? ""),
          purifierModel: String(d.purifierModel ?? d.productName ?? ""),
          serviceType: String(d.serviceType ?? "General servicing"),
          preferredDate: String(d.preferredDate ?? ""),
          serviceAddress: String(d.serviceAddress ?? d.address ?? ""),
          problemDescription: String(
            d.problemDescription ?? d.issueDescription ?? ""
          ),
          assignedTechnician: d.assignedTechnician
            ? String(d.assignedTechnician)
            : undefined,
          adminRemarks: d.adminRemarks ? String(d.adminRemarks) : undefined,
          status: String(d.status ?? "Pending") as ServiceRequestStatus,
          createdAtLabel: formatDateLabel(row.createTimeMs),
        };
      });
      setServiceRequests(loadedServices);

      const notifMap = new Map<
        string,
        { ms: number; notif: SampleNotification }
      >();
      for (const row of [...userNotifRows, ...broadcastNotifRows]) {
        const d = row.data;
        notifMap.set(row.id, {
          ms: row.createTimeMs,
          notif: {
            id: row.id,
            type: normalizeNotificationType(d.type),
            title: String(d.title ?? "AquaPure Update"),
            message: String(d.message ?? ""),
            timestamp: formatDateLabel(row.createTimeMs),
            isRead: Boolean(d.isRead),
          },
        });
      }

      const loadedNotifs = Array.from(notifMap.values())
        .sort((a, b) => b.ms - a.ms)
        .map((entry) => entry.notif);

      setNotifications(loadedNotifs);
    } finally {
      setIsLoadingServices(false);
    }
  }, [isAuthenticated, user?.uid, user?.idToken, user?.fullName, user?.phone]);

  useEffect(() => {
    refreshServicesAndNotifications();
  }, [refreshServicesAndNotifications]);

  function addNotification(
    item: Omit<SampleNotification, "id" | "timestamp" | "isRead">
  ) {
    const newId = `notif-${Date.now().toString(36)}-${Math.floor(100 + Math.random() * 900)}`;
    const newEntry: SampleNotification = {
      id: newId,
      timestamp: "Just now",
      isRead: false,
      ...item,
    };
    setNotifications((prev) => [newEntry, ...prev]);

    if (
      user?.uid &&
      user.idToken &&
      (item.type === "Order confirmation" || item.type === "Service updates")
    ) {
      firestoreSetDocRest(
        "notifications",
        newId,
        {
          userId: user.uid,
          type: item.type,
          title: item.title,
          message: item.message,
          isRead: false,
          createdAt: new Date(),
        },
        user.idToken
      ).catch(() => {});
    }
  }

  function markNotificationRead(id: string) {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isRead: true } : item))
    );
    if (user?.idToken) {
      firestorePatchFieldsRest(
        "notifications",
        id,
        { isRead: true },
        user.idToken
      ).catch(() => {});
    }
  }

  function markAllNotificationsRead() {
    setNotifications((prev) => {
      if (user?.idToken) {
        for (const item of prev) {
          if (!item.isRead) {
            firestorePatchFieldsRest(
              "notifications",
              item.id,
              { isRead: true },
              user.idToken
            ).catch(() => {});
          }
        }
      }
      return prev.map((item) => ({ ...item, isRead: true }));
    });
  }

  async function submitServiceRequest(
    input: SubmitServiceInput
  ): Promise<ServiceBookingRequest> {
    const now = new Date();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const requestNumber = `AQP-SRV-${now.getFullYear()}-${randomSuffix}`;
    const serviceId = `srv-${Date.now().toString(36)}-${randomSuffix}`;

    const uid = input.userId ?? user?.uid;
    const token = input.idToken ?? user?.idToken;

    if (uid && token) {
      await firestoreSetDocRest(
        "services",
        serviceId,
        {
          userId: uid,
          customerName: input.customerName.trim(),
          phone: input.phone.trim(),
          purifierModel: input.purifierModel.trim(),
          productName: input.purifierModel.trim(),
          serviceType: input.serviceType,
          preferredDate: input.preferredDate.trim(),
          address: input.serviceAddress.trim(),
          serviceAddress: input.serviceAddress.trim(),
          problemDescription: input.problemDescription.trim(),
          issueDescription: input.problemDescription.trim(),
          status: "Pending",
          requestNumber,
          assignedTechnician: "",
          adminRemarks: "",
          createdAt: now,
          updatedAt: now,
        },
        token
      ).catch(() => {});
    }

    const createdRequest: ServiceBookingRequest = {
      id: serviceId,
      requestNumber,
      customerName: input.customerName.trim(),
      phone: input.phone.trim(),
      purifierModel: input.purifierModel.trim(),
      serviceType: input.serviceType,
      preferredDate: input.preferredDate.trim(),
      serviceAddress: input.serviceAddress.trim(),
      problemDescription: input.problemDescription.trim(),
      status: "Pending",
      createdAtLabel: formatDateLabel(now.getTime()),
    };

    setServiceRequests((prev) => [createdRequest, ...prev]);
    addNotification({
      type: "Service updates",
      title: `Service Request ${requestNumber} Received`,
      message: `${input.serviceType} booked for ${input.purifierModel.trim()} on ${input.preferredDate.trim()}.`,
    });

    return createdRequest;
  }

  const unreadCount = notifications.filter((item) => !item.isRead).length;

  return (
    <ServiceContext.Provider
      value={{
        serviceRequests,
        notifications,
        unreadCount,
        isLoadingServices,
        refreshServicesAndNotifications,
        submitServiceRequest,
        addNotification,
        markNotificationRead,
        markAllNotificationsRead,
      }}>
      {children}
    </ServiceContext.Provider>
  );
}

export function useServicesAndNotifications() {
  const context = useContext(ServiceContext);
  if (!context) {
    throw new Error(
      "useServicesAndNotifications must be used inside a ServiceProvider"
    );
  }
  return context;
}

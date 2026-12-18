/**
 * Service Requests & Live Notifications Context (mobile-app)
 *
 * Manages customer technician service bookings (syncing with Firestore REST
 * when signed in with Firebase Auth token) and live notifications with read state.
 */

import React, { createContext, useContext, useState } from "react";

import {
  SAMPLE_NOTIFICATIONS,
  type SampleNotification,
} from "@/data/catalogData";

export type ServiceRequestStatus =
  | "Pending"
  | "Approved"
  | "Technician Assigned"
  | "In Progress"
  | "Completed"
  | "Rejected";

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
  submitServiceRequest: (input: SubmitServiceInput) => Promise<ServiceBookingRequest>;
  addNotification: (
    item: Omit<SampleNotification, "id" | "timestamp" | "isRead">
  ) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const DEFAULT_FIREBASE_PROJECT_ID = "waterpurifierapp-8af26";
const ServiceContext = createContext<ServiceContextValue | undefined>(undefined);

export function ServiceProvider({ children }: { children: React.ReactNode }) {
  const [serviceRequests, setServiceRequests] = useState<ServiceBookingRequest[]>([]);
  const [notifications, setNotifications] =
    useState<SampleNotification[]>(SAMPLE_NOTIFICATIONS);

  function addNotification(
    item: Omit<SampleNotification, "id" | "timestamp" | "isRead">
  ) {
    const newEntry: SampleNotification = {
      id: `notif-${Date.now().toString(36)}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: "Just now",
      isRead: false,
      ...item,
    };
    setNotifications((prev) => [newEntry, ...prev]);
  }

  function markNotificationRead(id: string) {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isRead: true } : item))
    );
  }

  function markAllNotificationsRead() {
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
  }

  async function submitServiceRequest(
    input: SubmitServiceInput
  ): Promise<ServiceBookingRequest> {
    const now = new Date();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const requestNumber = `AQP-SRV-${now.getFullYear()}-${randomSuffix}`;
    let id = `srv-${Date.now().toString(36)}`;

    if (input.userId && input.idToken) {
      const projectId =
        process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
        DEFAULT_FIREBASE_PROJECT_ID;
      try {
        const response = await fetch(
          `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
            projectId
          )}/databases/(default)/documents/services`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${input.idToken}`,
            },
            body: JSON.stringify({
              fields: {
                userId: { stringValue: input.userId },
                customerName: { stringValue: input.customerName.trim() },
                phone: { stringValue: input.phone.trim() },
                productName: { stringValue: input.purifierModel.trim() },
                serviceType: { stringValue: input.serviceType },
                preferredDate: { stringValue: input.preferredDate.trim() },
                serviceAddress: { stringValue: input.serviceAddress.trim() },
                issueDescription: {
                  stringValue: input.problemDescription.trim(),
                },
                status: { stringValue: "Pending" },
                requestNumber: { stringValue: requestNumber },
              },
            }),
          }
        );

        if (response.ok) {
          const createdDoc = (await response.json()) as { name?: string };
          const remoteId = createdDoc.name?.split("/").pop();
          if (remoteId) id = remoteId;
        }
      } catch {
        // Keep smooth offline/local fallback if network or auth rules reject REST write.
      }
    }

    const createdRequest: ServiceBookingRequest = {
      id,
      requestNumber,
      customerName: input.customerName.trim(),
      phone: input.phone.trim(),
      purifierModel: input.purifierModel.trim(),
      serviceType: input.serviceType,
      preferredDate: input.preferredDate.trim(),
      serviceAddress: input.serviceAddress.trim(),
      problemDescription: input.problemDescription.trim(),
      status: "Pending",
      createdAtLabel: now.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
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

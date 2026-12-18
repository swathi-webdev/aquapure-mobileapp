
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
} from "react-native";

const products = [
  {
    id: "1",
    name: "Aqua RO Water Purifier",
    price: 8500,
  },
  {
    id: "2",
    name: "Water Dispenser",
    price: 4500,
  },
  {
    id: "3",
    name: "RO Filter",
    price: 1200,
  },
];

export default function ProductsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>AquaPure</Text>
      <Text style={styles.subtitle}>Water Purifier Products</Text>

      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.price}>₹{item.price}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F8FA",
    padding: 20,
    paddingTop: 60,
  },
  heading: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#087E8B",
  },
  subtitle: {
    fontSize: 18,
    marginVertical: 20,
  },
  card: {
    backgroundColor: "white",
    padding: 20,
    marginBottom: 12,
    borderRadius: 10,
  },
  name: {
    fontSize: 17,
    fontWeight: "bold",
  },
  price: {
    fontSize: 16,
    color: "#087E8B",
    marginTop: 8,
  },
});

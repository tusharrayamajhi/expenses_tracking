// app/(main_app)/paymentDetails.tsx
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useAuth } from "@/src/context/auth";
import { useDrizzle } from "@/src/db/client";
import {
    addPaymentDetail,
    deletePaymentDetail,
    getPaymentDetailsForUser,
    updatePaymentDetail,
} from "@/src/db/paymentOperation";
import { PaymentDetail } from "@/src/db/schema";
import { Ionicons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import { useTheme } from "@react-navigation/native";
import * as Linking from "expo-linking"; // <--- NEW: For specific app deep links (optional)
import React, { useCallback, useEffect, useState } from "react";
import {
    Alert,
    Button,
    FlatList,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Share, // <--- NEW: For native sharing
    StyleSheet,
    Switch, // <--- NEW: For isPrimary toggle
    TextInput,
    View,
} from "react-native";

export default function PaymentDetailsScreen() {
  const db = useDrizzle();
  const {user} = useAuth();
  const {colors} = useTheme();

  // --- State for Payment Details List ---
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- State for Add/Edit Payment Detail Modal Form ---
  const [isModalVisible, setModalVisible] = useState(false);
  const [label, setLabel] = useState("");
  const [type, setType] = useState<PaymentDetail["type"]>("BANK_ACCOUNT");
  const [providerName, setProviderName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [branchName, setBranchName] = useState("");
  const [qrImageUrl, setQrImageUrl] = useState("");
  const [isPrimary, setIsPrimary] = useState(false);

  // --- Form specific state for editing ---
  const [isEditing, setIsEditing] = useState(false);
  const [editingDetailId, setEditingDetailId] = useState<number | null>(null);

  // --- Fetch Payment Details ---
  const fetchPaymentDetails = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const fetchedDetails = await getPaymentDetailsForUser(db, user.id);
      setPaymentDetails(fetchedDetails);
      setError(null);
    } catch (err) {
      console.error("Failed to fetch payment details:", err);
      setError("Failed to load payment details.");
    } finally {
      setLoading(false);
    }
  }, [db, user]);

  useEffect(() => {
    fetchPaymentDetails();
  }, [fetchPaymentDetails, isModalVisible]); // Re-fetch when modal closes (new/updated detail)

  // --- Reset Form Fields ---
  const resetForm = useCallback(() => {
    setLabel("");
    setType("BANK_ACCOUNT");
    setProviderName("");
    setAccountName("");
    setAccountNumber("");
    setBranchName("");
    setQrImageUrl("");
    setIsPrimary(false);
    setIsEditing(false);
    setEditingDetailId(null);
  }, []);

  // --- Handle Add/Update Payment Detail ---
  const handleAddOrUpdatePaymentDetail = async () => {
    if (!user?.id) {
      Alert.alert("Error", "User not logged in.");
      return;
    }
    if (!label.trim() || !providerName.trim() || !accountName.trim()) {
      Alert.alert(
        "Error",
        "Label, Provider Name, and Account Name are required.",
      );
      return;
    }
    // Specific validation based on type
    if (type === "BANK_ACCOUNT" && !accountNumber.trim()) {
      Alert.alert("Error", "Account Number is required for Bank Account type.");
      return;
    }
    if (type === "WALLET" && !accountNumber.trim()) {
      Alert.alert("Error", "Phone/ID is required for Wallet type.");
      return;
    }

    const detailData: Omit<
      PaymentDetail,
      "id" | "userId" | "createdAt" | "updatedAt" | "deletedAt"
    > = {
      label: label.trim(),
      type: type,
      providerName: providerName.trim(),
      accountName: accountName.trim(),
      accountNumber: accountNumber.trim() || null, // Optional for QR_ONLY, required for others
      branchName: branchName.trim() || null,
      qrImageUrl: qrImageUrl.trim() || null,
      isPrimary: isPrimary,
    };

    try {
      if (isEditing && editingDetailId !== null) {
        await updatePaymentDetail(db, editingDetailId, detailData); // The CRUD function handles isPrimary logic
        Alert.alert("Success", "Payment detail updated successfully!");
      } else {
        await addPaymentDetail(db, user.id, detailData); // The CRUD function handles isPrimary logic
        Alert.alert("Success", "Payment detail added successfully!");
      }
      setModalVisible(false); // Close modal
      resetForm();
      fetchPaymentDetails(); // Refresh list
    } catch (err: any) {
      console.error("Error adding/updating payment detail:", err);
      if (err.message && err.message.includes("UNIQUE constraint failed")) {
        Alert.alert(
          "Error",
          "A payment detail with this label already exists or you already have a primary for this type.",
        );
      } else {
        Alert.alert(
          "Error",
          `Failed to ${isEditing ? "update" : "add"} payment detail. Please try again.`,
        );
      }
    }
  };

  // --- Handle Edit Button Press ---
  const handleEditPress = (detail: PaymentDetail) => {
    setLabel(detail.label);
    setType(detail.type);
    setProviderName(detail.providerName);
    setAccountName(detail.accountName);
    setAccountNumber(detail.accountNumber || "");
    setBranchName(detail.branchName || "");
    setQrImageUrl(detail.qrImageUrl || "");
    setIsPrimary(detail.isPrimary ?? true);
    setIsEditing(true);
    setEditingDetailId(detail.id);
    setModalVisible(true); // Open modal for editing
  };

  // --- Handle Delete Payment Detail ---
  const handleDeletePaymentDetail = async (id: number) => {
    Alert.alert(
      "Confirm Delete",
      "Are you sure you want to delete this payment detail? This cannot be undone.",
      [
        {text: "Cancel", style: "cancel"},
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deletePaymentDetail(db, id);
              Alert.alert("Success", "Payment detail deleted successfully!");
              fetchPaymentDetails(); // Refresh list
              if (editingDetailId === id) {
                resetForm(); // Clear form if current edited detail is deleted
              }
            } catch (err) {
              console.error("Error deleting payment detail:", err);
              Alert.alert(
                "Error",
                "Failed to delete payment detail. Please try again.",
              );
            }
          },
        },
      ],
    );
  };

  // --- Sharing Functionality (NEW) ---
  const formatDetailsForSharing = (detail: PaymentDetail): string => {
    let shareText = `My Payment Details:\n`;
    shareText += `Label: ${detail.label}\n`;
    shareText += `Type: ${detail.type.replace(/_/g, " ")}\n`;
    shareText += `Provider: ${detail.providerName}\n`;
    shareText += `Account Name: ${detail.accountName}\n`;

    if (detail.accountNumber) {
      shareText += `Account Number / ID: ${detail.accountNumber}\n`;
    }
    if (detail.branchName) {
      shareText += `Branch: ${detail.branchName}\n`;
    }
    if (detail.qrImageUrl) {
      shareText += `QR Image URL: ${detail.qrImageUrl}\n`;
    }
    if (detail.isPrimary) {
      shareText += `(Primary ${detail.type.replace(/_/g, " ")})\n`;
    }
    shareText += `\nShared via MyFinanceApp`; // Add a branding
    return shareText;
  };

  const handleShareDetails = async (detail: PaymentDetail) => {
    const message = formatDetailsForSharing(detail);
    try {
      await Share.share({
        message: message,
        title: `Share ${detail.label} Details`,
      });
    } catch (error: any) {
      Alert.alert("Sharing Error", error.message);
      console.error("Error sharing:", error);
    }
  };

  const handleShareToWhatsApp = async (detail: PaymentDetail) => {
    const message = encodeURIComponent(formatDetailsForSharing(detail));
    const url = `whatsapp://send?text=${message}`;

    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert(
          "WhatsApp Not Installed",
          "Please install WhatsApp to share directly.",
        );
      }
    } catch (error: any) {
      Alert.alert("Sharing Error", error.message);
      console.error("Error sharing to WhatsApp:", error);
    }
  };

  if (loading) {
    return (
      <ThemedView style={styles.centeredContainer}>
        <ThemedText>Loading payment details...</ThemedText>
      </ThemedView>
    );
  }

  if (error) {
    return (
      <ThemedView style={styles.centeredContainer}>
        <ThemedText>Error: {error}</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={styles.header}>
        Payment Details
      </ThemedText>

      {/* --- Payment Details List --- */}
      <FlatList
        data={paymentDetails}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({item}) => (
          <Pressable
            style={[
              styles.detailItem,
              {borderColor: colors.border, backgroundColor: colors.card},
            ]}
            onPress={() => handleEditPress(item)}>
            <View style={styles.detailContent}>
              <ThemedText type="subtitle" style={styles.detailLabel}>
                {item.label}
              </ThemedText>
              <ThemedText type="defaultSemiBold">
                {item.providerName} - {item.accountName}
                {item.accountNumber ? ` (${item.accountNumber})` : ""}
              </ThemedText>
              {item.branchName && (
                <ThemedText type="default">
                  Branch: {item.branchName}
                </ThemedText>
              )}
              {item.qrImageUrl && (
                <ThemedText type="default">QR Available</ThemedText>
              )}
              {item.isPrimary && (
                <ThemedText type="default" style={styles.primaryTag}>
                  Primary
                </ThemedText>
              )}
            </View>
            <View style={styles.detailActions}>
              <Pressable
                onPress={() => handleShareDetails(item)}
                style={({pressed}) => ({
                  opacity: pressed ? 0.5 : 1,
                  marginRight: 10,
                })}>
                <Ionicons
                  name="share-outline"
                  size={24}
                  color={colors.primary}
                />
              </Pressable>
              {/* <Pressable onPress={() => handleShareToWhatsApp(item)} style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, marginRight: 10 })}>
                <Ionicons name="logo-whatsapp" size={24} color="green" />
              </Pressable> */}
              <Pressable
                onPress={() => handleEditPress(item)}
                style={({pressed}) => ({
                  opacity: pressed ? 0.5 : 1,
                  marginRight: 10,
                })}>
                <Ionicons name="pencil-outline" size={24} color={colors.text} />
              </Pressable>
              <Pressable
                onPress={() => handleDeletePaymentDetail(item.id)}
                style={({pressed}) => ({opacity: pressed ? 0.5 : 1})}>
                <Ionicons name="trash-outline" size={24} color="red" />
              </Pressable>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={() => (
          <ThemedText style={styles.emptyText}>
            No payment details found. Add one to easily share!
          </ThemedText>
        )}
        style={styles.detailList}
        contentContainerStyle={styles.detailListContent}
      />

      {/* --- Add New Payment Detail Button (Fixed at Bottom) --- */}
      <View style={styles.addButtonContainer}>
        <Button
          title="Add New Payment Detail"
          onPress={() => {
            resetForm();
            setModalVisible(true);
          }}
        />
      </View>

      {/* --- Add/Edit Payment Detail Modal --- */}
      <Modal
        animationType="slide"
        transparent={false}
        visible={isModalVisible}
        onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardAvoidingContainer}
          keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}>
          <ScrollView
            contentContainerStyle={[
              styles.scrollViewContent,
              {backgroundColor: colors.background},
            ]}>
            <ThemedView
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 20,
              }}>
              <ThemedText type="title" style={styles.modalHeader}>
                {isEditing ? "Edit Payment Detail" : "Add New Payment Detail"}
              </ThemedText>
              <Button
                title="Cancel"
                onPress={() => setModalVisible(false)}
                color={colors.text}
              />
            </ThemedView>

            {/* Label */}
            <ThemedText style={styles.label}>Label:</ThemedText>
            <TextInput
              placeholder="e.g., My Bank Account, eSewa Wallet"
              placeholderTextColor={colors.text}
              value={label}
              onChangeText={setLabel}
              style={[
                styles.input,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.card,
                  color: colors.text,
                },
              ]}
            />

            {/* Type */}
            <ThemedText style={styles.label}>Type:</ThemedText>
            <Picker
              selectedValue={type}
              onValueChange={(itemValue) =>
                setType(itemValue as PaymentDetail["type"])
              }
              style={[
                styles.picker,
                {color: colors.text, backgroundColor: colors.card},
              ]}>
              <Picker.Item label="Bank Account" value="BANK_ACCOUNT" />
              <Picker.Item label="Wallet (e.g. eSewa, Khalti)" value="WALLET" />
              <Picker.Item label="QR Only" value="QR_ONLY" />
            </Picker>

            {/* Provider Name */}
            <ThemedText style={styles.label}>Provider Name:</ThemedText>
            <TextInput
              placeholder={
                type === "BANK_ACCOUNT"
                  ? "e.g., Nabil Bank"
                  : type === "WALLET"
                    ? "e.g., eSewa"
                    : "e.g., AnyPay"
              }
              placeholderTextColor={colors.text}
              value={providerName}
              onChangeText={setProviderName}
              style={[
                styles.input,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.card,
                  color: colors.text,
                },
              ]}
            />

            {/* Account Name */}
            <ThemedText style={styles.label}>Account Name:</ThemedText>
            <TextInput
              placeholder="e.g., Your Name"
              placeholderTextColor={colors.text}
              value={accountName}
              onChangeText={setAccountName}
              style={[
                styles.input,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.card,
                  color: colors.text,
                },
              ]}
            />

            {/* Account Number / Phone (Conditional) */}
            {type !== "QR_ONLY" && (
              <>
                <ThemedText style={styles.label}>
                  {type === "BANK_ACCOUNT"
                    ? "Account Number:"
                    : "Phone / Wallet ID:"}
                </ThemedText>
                <TextInput
                  placeholder={
                    type === "BANK_ACCOUNT"
                      ? "e.g., 0123456789"
                      : "e.g., 98XXXXXXXX"
                  }
                  placeholderTextColor={colors.text}
                  value={accountNumber}
                  onChangeText={setAccountNumber}
                  keyboardType={
                    type === "BANK_ACCOUNT" ? "numeric" : "phone-pad"
                  }
                  style={[
                    styles.input,
                    {
                      borderColor: colors.border,
                      backgroundColor: colors.card,
                      color: colors.text,
                    },
                  ]}
                />
              </>
            )}

            {/* Branch Name (Only for BANK_ACCOUNT) */}
            {type === "BANK_ACCOUNT" && (
              <>
                <ThemedText style={styles.label}>
                  Branch Name (Optional):
                </ThemedText>
                <TextInput
                  placeholder="e.g., Thamel Branch"
                  placeholderTextColor={colors.text}
                  value={branchName}
                  onChangeText={setBranchName}
                  style={[
                    styles.input,
                    {
                      borderColor: colors.border,
                      backgroundColor: colors.card,
                      color: colors.text,
                    },
                  ]}
                />
              </>
            )}

            {/* QR Image URL (Optional) */}
            <ThemedText style={styles.label}>
              QR Image URL (Optional):
            </ThemedText>
            <TextInput
              placeholder="e.g., https://example.com/myqr.png"
              placeholderTextColor={colors.text}
              value={qrImageUrl}
              onChangeText={setQrImageUrl}
              style={[
                styles.input,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.card,
                  color: colors.text,
                },
              ]}
            />

            {/* Is Primary Toggle */}
            <ThemedView style={styles.primaryToggleContainer}>
              <ThemedText style={styles.label}>
                Set as Primary for this Type:
              </ThemedText>
              <Switch
                onValueChange={setIsPrimary}
                value={isPrimary}
                trackColor={{false: colors.border, true: colors.primary}}
                thumbColor={isPrimary ? colors.notification : colors.card}
              />
            </ThemedView>

            <View style={styles.modalButtonContainer}>
              <Button
                title={isEditing ? "Save Changes" : "Add Payment Detail"}
                onPress={handleAddOrUpdatePaymentDetail}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  centeredContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  header: {
    textAlign: "center",
    marginVertical: 10,
  },
  detailList: {
    flex: 1,
  },
  detailListContent: {
    paddingBottom: 20,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    marginVertical: 8,
    borderWidth: 1,
    borderRadius: 8,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 5,
  },
  primaryTag: {
    backgroundColor: "#e0ffe0", // Light green, adjust for theme
    color: "green",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
    alignSelf: "flex-start", // Align to start of its flex container
    marginTop: 5,
    fontSize: 12,
  },
  detailActions: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 15,
  },
  emptyText: {
    textAlign: "center",
    marginTop: 20,
    fontStyle: "italic",
  },
  addButtonContainer: {
    marginTop: 10,
    marginBottom: 10,
  },
  // --- Modal Specific Styles ---
  keyboardAvoidingContainer: {
    flex: 1,
  },
  scrollViewContent: {
    flexGrow: 1,
    padding: 16,
    paddingTop: Platform.OS === "android" ? 16 : 50,
    paddingBottom: 50,
  },
  modalHeader: {
    flex: 1,
    textAlign: "center",
    paddingLeft: 50,
  },
  label: {
    marginTop: 15,
    marginBottom: 5,
    fontSize: 16,
  },
  input: {
    width: "100%",
    padding: 12,
    borderWidth: 1,
    borderRadius: 8,
    fontSize: 16,
  },
  picker: {
    width: "100%",
    padding: 0,
    height: Platform.OS === "ios" ? 150 : 50,
  },
  primaryToggleContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 15,
    marginBottom: 10,
  },
  modalButtonContainer: {
    marginTop: 30,
    marginBottom: 20,
  },
});

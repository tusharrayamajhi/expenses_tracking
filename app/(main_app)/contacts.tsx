// // app/(main_app)/contacts.tsx
// import { ThemedText } from "@/components/themed-text";
// import { ThemedView } from "@/components/themed-view";
// import { useAuth } from "@/src/context/auth";
// import { useDrizzle } from "@/src/db/client";
// import {
//     addContact,
//     deleteContact,
//     getContactsForUser,
//     updateContact,
// } from "@/src/db/contactOperation";
// import { Contact } from "@/src/db/schema"; // Import base Contact type
// import { Ionicons } from "@expo/vector-icons";
// import { useTheme } from "@react-navigation/native";
// import React, { useCallback, useEffect, useState } from "react";
// import {
//     Alert,
//     Button,
//     FlatList,
//     KeyboardAvoidingView,
//     Modal,
//     Platform,
//     Pressable,
//     ScrollView,
//     StyleSheet,
//     TextInput,
//     View,
// } from "react-native";

// export default function ContactsScreen() {
//   const db = useDrizzle();
//   const {user} = useAuth();
//   const {colors} = useTheme();

//   // --- State for Contact List ---
//   const [contacts, setContacts] = useState<Contact[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);

//   // --- State for Add/Edit Contact Modal Form ---
//   const [isModalVisible, setModalVisible] = useState(false);
//   const [name, setName] = useState("");
//   const [phone, setPhone] = useState(""); // Phone is optional in schema
//   // outstandingBalance is managed by transactions, not directly editable here

//   // --- Form specific state for editing ---
//   const [isEditing, setIsEditing] = useState(false);
//   const [editingContactId, setEditingContactId] = useState<number | null>(null);

//   // --- Fetch Contacts ---
//   const fetchContacts = useCallback(async () => {
//     if (!user?.id) {
//       setLoading(false);
//       return;
//     }
//     try {
//       setLoading(true);
//       const fetchedContacts = await getContactsForUser(db, user.id);
//       setContacts(fetchedContacts);
//       setError(null);
//     } catch (err) {
//       console.error("Failed to fetch contacts:", err);
//       setError("Failed to load contacts.");
//     } finally {
//       setLoading(false);
//     }
//   }, [db, user]);

//   useEffect(() => {
//     fetchContacts();
//   }, [fetchContacts, isModalVisible]); // Re-fetch when modal closes (new/updated contact)

//   // --- Reset Form Fields ---
//   const resetForm = useCallback(() => {
//     setName("");
//     setPhone("");
//     setIsEditing(false);
//     setEditingContactId(null);
//   }, []);

//   // --- Handle Add/Update Contact ---
//   const handleAddOrUpdateContact = async () => {
//     if (!user?.id) {
//       Alert.alert("Error", "User not logged in.");
//       return;
//     }
//     if (!name.trim()) {
//       Alert.alert("Error", "Contact name cannot be empty.");
//       return;
//     }

//     const contactData = {
//       name: name.trim(),
//       phone: phone.trim() || null, // Allow phone to be optional
//       outstandingBalance: 0, // Initialize outstanding balance
//     };

//     try {
//       if (isEditing && editingContactId !== null) {
//         await updateContact(db, editingContactId, contactData);
//         Alert.alert("Success", "Contact updated successfully!");
//       } else {
//         await addContact(db, user.id, contactData); // addContact will initialize outstandingBalance to 0
//         Alert.alert("Success", "Contact added successfully!");
//       }
//       setModalVisible(false); // Close modal
//       resetForm();
//       fetchContacts(); // Refresh list
//     } catch (err: any) {
//       console.error("Error adding/updating contact:", err);
//       if (err.message && err.message.includes("UNIQUE constraint failed")) {
//         Alert.alert(
//           "Error",
//           "A contact with this name already exists for this user.",
//         );
//       } else {
//         Alert.alert(
//           "Error",
//           `Failed to ${isEditing ? "update" : "add"} contact. Please try again.`,
//         );
//       }
//     }
//   };

//   // --- Handle Edit Button Press ---
//   const handleEditPress = (contact: Contact) => {
//     setName(contact.name);
//     setPhone(contact.phone || "");
//     setIsEditing(true);
//     setEditingContactId(contact.id);
//     setModalVisible(true); // Open modal for editing
//   };

//   // --- Handle Delete Contact ---
//   const handleDeleteContact = async (id: number) => {
//     Alert.alert(
//       "Confirm Delete",
//       "Are you sure you want to delete this contact? This will not affect existing transactions but the contact will no longer appear.",
//       [
//         {text: "Cancel", style: "cancel"},
//         {
//           text: "Delete",
//           style: "destructive",
//           onPress: async () => {
//             try {
//               await deleteContact(db, id);
//               Alert.alert("Success", "Contact deleted successfully!");
//               fetchContacts(); // Refresh list
//               if (editingContactId === id) {
//                 resetForm(); // Clear form if current edited contact is deleted
//               }
//             } catch (err) {
//               console.error("Error deleting contact:", err);
//               Alert.alert(
//                 "Error",
//                 "Failed to delete contact. Please try again.",
//               );
//             }
//           },
//         },
//       ],
//     );
//   };

//   if (loading) {
//     return (
//       <ThemedView style={styles.centeredContainer}>
//         <ThemedText>Loading contacts...</ThemedText>
//       </ThemedView>
//     );
//   }

//   if (error) {
//     return (
//       <ThemedView style={styles.centeredContainer}>
//         <ThemedText>Error: {error}</ThemedText>
//       </ThemedView>
//     );
//   }

//   return (
//     <ThemedView style={styles.container}>
//       <ThemedText type="title" style={styles.header}>
//         My Contacts (Udharo)
//       </ThemedText>

//       {/* --- Contact List --- */}
//       <FlatList
//         data={contacts}
//         keyExtractor={(item) => item.id.toString()}
//         renderItem={({item}) => (
//           <Pressable
//             style={[
//               styles.contactItem,
//               {borderColor: colors.border, backgroundColor: colors.card},
//             ]}
//             onPress={() => handleEditPress(item)} // Tapping opens edit modal
//           >
//             <View style={styles.contactDetails}>
//               <ThemedText type="subtitle" style={styles.contactName}>
//                 {item.name}
//               </ThemedText>
//               {item.phone && (
//                 <ThemedText type="default">{item.phone}</ThemedText>
//               )}
//               <ThemedText
//                 type="defaultSemiBold"
//                 style={
//                   (item.outstandingBalance ?? 0) > 0
//                     ? {color: "green"}
//                     : (item.outstandingBalance ?? 0) < 0
//                       ? {color: "red"}
//                       : {color: colors.text}
//                 }>
//                 Outstanding: NPR {(item.outstandingBalance ?? 0).toFixed(2)}
//                 {(item.outstandingBalance ?? 0) > 0
//                   ? " (You Owe)"
//                   : (item.outstandingBalance ?? 0) < 0
//                     ? " (Owed to You)"
//                     : ""}
//               </ThemedText>
//             </View>
//             <View style={styles.contactActions}>
//               <Pressable
//                 onPress={() => handleEditPress(item)}
//                 style={({pressed}) => ({opacity: pressed ? 0.5 : 1})}>
//                 <Ionicons name="pencil-outline" size={24} color={colors.text} />
//               </Pressable>
//               <Pressable
//                 onPress={() => handleDeleteContact(item.id)}
//                 style={({pressed}) => ({
//                   opacity: pressed ? 0.5 : 1,
//                   marginLeft: 10,
//                 })}>
//                 <Ionicons name="trash-outline" size={24} color="red" />
//               </Pressable>
//             </View>
//           </Pressable>
//         )}
//         ListEmptyComponent={() => (
//           <ThemedText style={styles.emptyText}>
//             No contacts found. Add a contact for lending/borrowing!
//           </ThemedText>
//         )}
//         style={styles.contactList}
//         contentContainerStyle={styles.contactListContent}
//       />

//       {/* --- Add New Contact Button (Fixed at Bottom) --- */}
//       <View style={styles.addButtonContainer}>
//         <Button
//           title="Add New Contact"
//           onPress={() => {
//             resetForm(); // Reset form for new entry
//             setModalVisible(true);
//           }}
//         />
//       </View>

//       {/* --- Add/Edit Contact Modal --- */}
//       <Modal
//         animationType="slide"
//         transparent={false}
//         visible={isModalVisible}
//         onRequestClose={() => setModalVisible(false)}>
//         <KeyboardAvoidingView
//           behavior={Platform.OS === "ios" ? "padding" : "height"}
//           style={styles.keyboardAvoidingContainer}
//           keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}>
//           <ScrollView
//             contentContainerStyle={[
//               styles.scrollViewContent,
//               {backgroundColor: colors.background},
//             ]}>
//             <ThemedView
//               style={{
//                 flexDirection: "row",
//                 justifyContent: "space-between",
//                 alignItems: "center",
//                 marginBottom: 20,
//               }}>
//               <ThemedText type="title" style={styles.modalHeader}>
//                 {isEditing ? "Edit Contact" : "Add New Contact"}
//               </ThemedText>
//               <Button
//                 title="Cancel"
//                 onPress={() => setModalVisible(false)}
//                 color={colors.text}
//               />
//             </ThemedView>

//             {/* Contact Name */}
//             <ThemedText style={styles.label}>Contact Name:</ThemedText>
//             <TextInput
//               placeholder="e.g., Ram Bahadur"
//               placeholderTextColor={colors.text}
//               value={name}
//               onChangeText={setName}
//               style={[
//                 styles.input,
//                 {
//                   borderColor: colors.border,
//                   backgroundColor: colors.card,
//                   color: colors.text,
//                 },
//               ]}
//             />

//             {/* Phone (Optional) */}
//             <ThemedText style={styles.label}>Phone (Optional):</ThemedText>
//             <TextInput
//               placeholder="e.g., 98XXXXXXXX"
//               placeholderTextColor={colors.text}
//               value={phone}
//               onChangeText={setPhone}
//               keyboardType="phone-pad"
//               style={[
//                 styles.input,
//                 {
//                   borderColor: colors.border,
//                   backgroundColor: colors.card,
//                   color: colors.text,
//                 },
//               ]}
//             />

//             <View style={styles.modalButtonContainer}>
//               <Button
//                 title={isEditing ? "Save Changes" : "Add Contact"}
//                 onPress={handleAddOrUpdateContact}
//               />
//             </View>
//           </ScrollView>
//         </KeyboardAvoidingView>
//       </Modal>
//     </ThemedView>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     padding: 16,
//   },
//   centeredContainer: {
//     flex: 1,
//     justifyContent: "center",
//     alignItems: "center",
//     padding: 20,
//   },
//   header: {
//     textAlign: "center",
//     marginVertical: 10,
//   },
//   contactList: {
//     flex: 1,
//   },
//   contactListContent: {
//     paddingBottom: 20,
//   },
//   contactItem: {
//     flexDirection: "row",
//     alignItems: "center",
//     padding: 15,
//     marginVertical: 8,
//     borderWidth: 1,
//     borderRadius: 8,
//   },
//   contactDetails: {
//     flex: 1,
//   },
//   contactName: {
//     fontSize: 18,
//     fontWeight: "bold",
//     marginBottom: 5,
//   },
//   contactActions: {
//     flexDirection: "row",
//     alignItems: "center",
//     marginLeft: 15,
//   },
//   emptyText: {
//     textAlign: "center",
//     marginTop: 20,
//     fontStyle: "italic",
//   },
//   addButtonContainer: {
//     marginTop: 10,
//     marginBottom: 10,
//   },
//   // --- Modal Specific Styles ---
//   keyboardAvoidingContainer: {
//     flex: 1,
//   },
//   scrollViewContent: {
//     flexGrow: 1,
//     padding: 16,
//     paddingTop: Platform.OS === "android" ? 16 : 50,
//     paddingBottom: 50,
//   },
//   modalHeader: {
//     flex: 1,
//     textAlign: "center",
//     paddingLeft: 50,
//   },
//   label: {
//     marginTop: 15,
//     marginBottom: 5,
//     fontSize: 16,
//   },
//   input: {
//     width: "100%",
//     padding: 12,
//     borderWidth: 1,
//     borderRadius: 8,
//     fontSize: 16,
//   },
//   modalButtonContainer: {
//     marginTop: 30,
//     marginBottom: 20,
//   },
// });



// app/(main_app)/contacts.tsx
import { useAuth } from "@/src/context/auth";
import { useDrizzle } from "@/src/db/client";
import {
  addContact,
  deleteContact,
  getContactsForUser,
  updateContact,
} from "@/src/db/contactOperation";
import { Contact } from "@/src/db/schema";
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const C = {
  bg: "#FFFFFF", surface: "#F9F9F9", surfaceAlt: "#F2F2F2",
  border: "#E8E8E8", borderDark: "#D0D0D0",
  black: "#0A0A0A", gray1: "#3A3A3A", gray2: "#6B6B6B", gray3: "#9B9B9B", gray4: "#C8C8C8",
  green: "#16A34A", red: "#DC2626", amber: "#D97706",
  textPrimary: "#0A0A0A", textSecondary: "#6B6B6B", textMuted: "#9B9B9B",
};

export default function ContactsScreen() {
  const db = useDrizzle();
  const { user } = useAuth();

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editingContactId, setEditingContactId] = useState<number | null>(null);

  const fetchContacts = useCallback(async () => {
    if (!user?.id) { setLoading(false); return; }
    try {
      setLoading(true);
      setContacts(await getContactsForUser(db, user.id));
      setError(null);
    } catch { setError("Failed to load contacts."); }
    finally { setLoading(false); }
  }, [db, user]);

  useEffect(() => { fetchContacts(); }, [fetchContacts, isModalVisible]);

  const resetForm = useCallback(() => { setName(""); setPhone(""); setIsEditing(false); setEditingContactId(null); }, []);

  const handleAddOrUpdateContact = async () => {
    if (!user?.id) { Alert.alert("Error", "User not logged in."); return; }
    if (!name.trim()) { Alert.alert("Error", "Contact name cannot be empty."); return; }
    const contactData = { name: name.trim(), phone: phone.trim() || null, outstandingBalance: 0 };
    try {
      if (isEditing && editingContactId !== null) {
        await updateContact(db, editingContactId, contactData);
        Alert.alert("Success", "Contact updated!");
      } else {
        await addContact(db, user.id, contactData);
        Alert.alert("Success", "Contact added!");
      }
      setModalVisible(false); resetForm(); fetchContacts();
    } catch (err: any) {
      if (err.message?.includes("UNIQUE constraint failed")) Alert.alert("Error", "A contact with this name already exists.");
      else Alert.alert("Error", `Failed to ${isEditing ? "update" : "add"} contact.`);
    }
  };

  const handleEditPress = (contact: Contact) => {
    setName(contact.name); setPhone(contact.phone || "");
    setIsEditing(true); setEditingContactId(contact.id); setModalVisible(true);
  };

  const handleDeleteContact = async (id: number) => {
    Alert.alert("Delete Contact", "Are you sure? Existing transactions will remain.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive", onPress: async () => {
          try { await deleteContact(db, id); fetchContacts(); if (editingContactId === id) resetForm(); }
          catch { Alert.alert("Error", "Failed to delete contact."); }
        }
      },
    ]);
  };

  if (loading) return (
    <View style={S.centeredContainer}>
      <Ionicons name="people-outline" size={32} color={C.gray4} />
      <Text style={S.centeredText}>Loading contacts…</Text>
    </View>
  );

  if (error) return (
    <View style={S.centeredContainer}>
      <Ionicons name="alert-circle-outline" size={32} color={C.red} />
      <Text style={S.centeredText}>{error}</Text>
    </View>
  );

  return (
    <View style={S.root}>
      <View style={S.pageHeader}>
        <View>
          <Text style={S.pageTitle}>Contacts</Text>
          <Text style={S.pageSubtitle}>Udharo management</Text>
        </View>
        <TouchableOpacity style={S.addBtn} onPress={() => { resetForm(); setModalVisible(true); }}>
          <Ionicons name="add" size={20} color={C.bg} />
          <Text style={S.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={contacts}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={S.listContent}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={S.separator} />}
        renderItem={({ item }) => {
          const bal = item.outstandingBalance ?? 0;
          const balColor = bal > 0 ? C.green : bal < 0 ? C.red : C.gray3;
          const balLabel = bal > 0 ? "You Owe" : bal < 0 ? "Owed to You" : "Settled";
          return (
            <Pressable style={S.contactCard} onPress={() => handleEditPress(item)}>
              <View style={S.contactAvatar}>
                <Text style={S.contactAvatarText}>{item.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={S.contactInfo}>
                <Text style={S.contactName}>{item.name}</Text>
                {item.phone && <Text style={S.contactPhone}>{item.phone}</Text>}
                <View style={S.balanceRow}>
                  <Text style={[S.balanceAmt, { color: balColor }]}>
                    Rs. {Math.abs(bal).toFixed(0)}
                  </Text>
                  <View style={[S.balanceBadge, { borderColor: balColor }]}>
                    <Text style={[S.balanceBadgeText, { color: balColor }]}>{balLabel}</Text>
                  </View>
                </View>
              </View>
              <View style={S.cardActions}>
                <TouchableOpacity style={S.iconBtn} onPress={() => handleEditPress(item)}>
                  <Ionicons name="pencil-outline" size={15} color={C.gray2} />
                </TouchableOpacity>
                <TouchableOpacity style={[S.iconBtn, { marginTop: 6 }]} onPress={() => handleDeleteContact(item.id)}>
                  <Ionicons name="trash-outline" size={15} color={C.red} />
                </TouchableOpacity>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={() => (
          <View style={S.emptyState}>
            <Ionicons name="people-outline" size={40} color={C.gray4} />
            <Text style={S.emptyTitle}>No contacts yet</Text>
            <Text style={S.emptySubtitle}>Add contacts to track lending & borrowing</Text>
          </View>
        )}
      />

      <Modal animationType="slide" transparent={false} visible={isModalVisible} onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
          <ScrollView style={S.modalRoot} contentContainerStyle={S.modalScroll}>
            <View style={S.modalHeader}>
              <Text style={S.modalTitle}>{isEditing ? "Edit Contact" : "New Contact"}</Text>
              <TouchableOpacity style={S.modalCloseBtn} onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={20} color={C.gray1} />
              </TouchableOpacity>
            </View>
            <Text style={S.fieldLabel}>Contact Name</Text>
            <TextInput placeholder="e.g., Ram Bahadur" placeholderTextColor={C.gray4} value={name} onChangeText={setName} style={S.textInput} />
            <Text style={S.fieldLabel}>Phone (Optional)</Text>
            <TextInput placeholder="e.g., 98XXXXXXXX" placeholderTextColor={C.gray4} value={phone} onChangeText={setPhone} keyboardType="phone-pad" style={S.textInput} />
            <TouchableOpacity style={S.submitBtn} onPress={handleAddOrUpdateContact}>
              <Text style={S.submitBtnText}>{isEditing ? "Save Changes" : "Add Contact"}</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  centeredContainer: { flex: 1, justifyContent: "center", alignItems: "center", gap: 10 },
  centeredText: { fontSize: 15, color: C.textSecondary },
  pageHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingTop: 60, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: C.border },
  pageTitle: { fontSize: 24, fontWeight: "800", color: C.textPrimary, letterSpacing: -0.5 },
  pageSubtitle: { fontSize: 12, color: C.textMuted, marginTop: 2 },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: C.black, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { fontSize: 14, fontWeight: "600", color: C.bg },
  listContent: { padding: 20, paddingBottom: 40 },
  separator: { height: 1, backgroundColor: C.border, marginLeft: 66 },
  contactCard: { flexDirection: "row", alignItems: "center", paddingVertical: 12, gap: 12 },
  contactAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.black, alignItems: "center", justifyContent: "center" },
  contactAvatarText: { fontSize: 18, fontWeight: "700", color: C.bg },
  contactInfo: { flex: 1, gap: 3 },
  contactName: { fontSize: 15, fontWeight: "700", color: C.textPrimary },
  contactPhone: { fontSize: 12, color: C.textMuted },
  balanceRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
  balanceAmt: { fontSize: 13, fontWeight: "700" },
  balanceBadge: { borderWidth: 1, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 1 },
  balanceBadgeText: { fontSize: 10, fontWeight: "600" },
  cardActions: { alignItems: "center" },
  iconBtn: { width: 30, height: 30, borderRadius: 8, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, alignItems: "center", justifyContent: "center" },
  emptyState: { alignItems: "center", paddingVertical: 60, gap: 10 },
  emptyTitle: { fontSize: 16, fontWeight: "600", color: C.gray2 },
  emptySubtitle: { fontSize: 13, color: C.textMuted },
  modalRoot: { flex: 1, backgroundColor: C.bg },
  modalScroll: { padding: 20, paddingTop: Platform.OS === "android" ? 20 : 56, paddingBottom: 60 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  modalTitle: { fontSize: 22, fontWeight: "800", color: C.textPrimary, letterSpacing: -0.5 },
  modalCloseBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, alignItems: "center", justifyContent: "center" },
  fieldLabel: { fontSize: 12, fontWeight: "600", color: C.textMuted, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 6, marginTop: 16 },
  textInput: { borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: C.textPrimary, backgroundColor: C.surface },
  submitBtn: { marginTop: 28, backgroundColor: C.black, borderRadius: 14, paddingVertical: 15, alignItems: "center" },
  submitBtnText: { fontSize: 15, fontWeight: "700", color: C.bg },
});
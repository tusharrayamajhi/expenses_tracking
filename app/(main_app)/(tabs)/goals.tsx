// // app/(main_app)/goals.tsx
// import { ThemedText } from "@/components/themed-text";
// import { ThemedView } from "@/components/themed-view";
// import { useAuth } from "@/src/context/auth";
// import {
//     addGoal,
//     deleteGoal,
//     getAccountsForUser, // To link goals to accounts
//     getGoalsForUser,
//     GoalWithAccount,
//     updateGoal,
// } from "@/src/db/GoalOperations";
// import { useDrizzle } from "@/src/db/client";
// import { Account, Goal } from "@/src/db/schema"; // Import base Goal and Account types
// import { Ionicons } from "@expo/vector-icons";
// import DateTimePicker from "@react-native-community/datetimepicker";
// import { Picker } from "@react-native-picker/picker";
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
//     ProgressBarAndroid, // Android specific progress bar
//     ScrollView,
//     StyleSheet,
//     TextInput,
//     TouchableOpacity,
//     View,
// } from "react-native";

// export default function GoalsScreen() {
//   const db = useDrizzle();
//   const {user} = useAuth();
//   const {colors} = useTheme();

//   // --- State for Goal List ---
//   const [goals, setGoals] = useState<GoalWithAccount[]>([]); // Using GoalWithAccount type
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);

//   // --- State for Add/Edit Goal Modal Form ---
//   const [isModalVisible, setModalVisible] = useState(false);
//   const [name, setName] = useState("");
//   const [targetAmount, setTargetAmount] = useState("");
//   const [currentAmount, setCurrentAmount] = useState(""); // Only editable if contributing/editing current
//   const [targetDate, setTargetDate] = useState(new Date());
//   const [showDatePicker, setShowDatePicker] = useState(false);
//   const [status, setStatus] = useState<Goal["status"]>("IN_PROGRESS");
//   const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
//     null,
//   ); // For linking to an account

//   // --- Form specific state for editing ---
//   const [isEditing, setIsEditing] = useState(false);
//   const [editingGoalId, setEditingGoalId] = useState<number | null>(null);

//   // --- Accounts for Picker ---
//   const [accounts, setAccounts] = useState<Account[]>([]);

//   // --- Fetch Goals and Accounts ---
//   const fetchGoalsAndAccounts = useCallback(async () => {
//     if (!user?.id) {
//       setLoading(false);
//       return;
//     }
//     try {
//       setLoading(true);
//       const [fetchedGoals, fetchedAccounts] = await Promise.all([
//         getGoalsForUser(db, user.id),
//         getAccountsForUser(db, user.id),
//       ]);
//       setGoals(fetchedGoals);
//       setAccounts(fetchedAccounts);
//       // Set default account if available and no account is selected
//       if (fetchedAccounts.length > 0 && selectedAccountId === null) {
//         setSelectedAccountId(fetchedAccounts[0].id.toString());
//       }
//       setError(null);
//     } catch (err) {
//       console.error("Failed to fetch goals or accounts:", err);
//       setError("Failed to load goals or accounts.");
//     } finally {
//       setLoading(false);
//     }
//   }, [db, user, selectedAccountId]);

//   useEffect(() => {
//     fetchGoalsAndAccounts();
//   }, [fetchGoalsAndAccounts, isModalVisible]); // Re-fetch when modal closes (new/updated goal)

//   // --- Reset Form Fields ---
//   const resetForm = useCallback(() => {
//     setName("");
//     setTargetAmount("");
//     setCurrentAmount(""); // Reset for a new goal
//     setTargetDate(new Date());
//     setStatus("IN_PROGRESS");
//     setSelectedAccountId(
//       accounts.length > 0 ? accounts[0].id.toString() : null,
//     );
//     setIsEditing(false);
//     setEditingGoalId(null);
//   }, [accounts]);

//   // --- Date Picker Handlers ---
//   const onDateChange = (event: any, selectedDate?: Date) => {
//     const currentDate = selectedDate || targetDate;
//     setShowDatePicker(Platform.OS === "ios");
//     setTargetDate(currentDate);
//   };

//   // --- Handle Add/Update Goal ---
//   const handleAddOrUpdateGoal = async () => {
//     if (!user?.id) {
//       Alert.alert("Error", "User not logged in.");
//       return;
//     }
//     if (
//       !name.trim() ||
//       !targetAmount.trim() ||
//       isNaN(parseFloat(targetAmount))
//     ) {
//       Alert.alert(
//         "Error",
//         "Please fill in a valid Goal Name and Target Amount.",
//       );
//       return;
//     }

//     const parsedTargetAmount = parseFloat(targetAmount);
//     const parsedCurrentAmount = parseFloat(currentAmount) || 0; // For new goals, it's 0

//     if (parsedTargetAmount <= 0) {
//       Alert.alert("Error", "Target amount must be positive.");
//       return;
//     }
//     if (parsedCurrentAmount < 0) {
//       Alert.alert("Error", "Current amount cannot be negative.");
//       return;
//     }
//     if (parsedCurrentAmount > parsedTargetAmount) {
//       Alert.alert(
//         "Warning",
//         "Current amount exceeds target amount. Consider adjusting the target or current amount.",
//       );
//     }

//     const goalData: Omit<
//       Goal,
//       "id" | "userId" | "createdAt" | "updatedAt" | "deletedAt"
//     > = {
//       name: name.trim(),
//       targetAmount: parsedTargetAmount,
//       currentAmount: parsedCurrentAmount,
//       targetDate: targetDate, // Drizzle will convert Date object to timestamp
//       status: status,
//       accountId: selectedAccountId ? parseInt(selectedAccountId) : null,
//     };

//     try {
//       if (isEditing && editingGoalId !== null) {
//         await updateGoal(db, editingGoalId, goalData);
//         Alert.alert("Success", "Goal updated successfully!");
//       } else {
//         await addGoal(db, user.id, goalData);
//         Alert.alert("Success", "Goal added successfully!");
//       }
//       setModalVisible(false); // Close modal
//       resetForm();
//       fetchGoalsAndAccounts(); // Refresh list
//     } catch (err: any) {
//       console.error("Error adding/updating goal:", err);
//       if (err.message && err.message.includes("UNIQUE constraint failed")) {
//         Alert.alert("Error", "A goal with this name already exists.");
//       } else {
//         Alert.alert(
//           "Error",
//           `Failed to ${isEditing ? "update" : "add"} goal. Please try again.`,
//         );
//       }
//     }
//   };

//   // --- Handle Edit Button Press ---
//   const handleEditPress = (goal: GoalWithAccount) => {
//     setName(goal.name);
//     setTargetAmount(goal.targetAmount.toString());
//     setCurrentAmount((goal.currentAmount ?? 0).toString());
//     setTargetDate(new Date(goal.targetDate || Date.now())); // Ensure it's a Date object
//     setStatus(goal.status);
//     setSelectedAccountId(goal.accountId ? goal.accountId.toString() : null);
//     setIsEditing(true);
//     setEditingGoalId(goal.id);
//     setModalVisible(true); // Open modal for editing
//   };

//   // --- Handle Delete Goal ---
//   const handleDeleteGoal = async (id: number) => {
//     Alert.alert(
//       "Confirm Delete",
//       "Are you sure you want to delete this goal? This cannot be undone.",
//       [
//         {text: "Cancel", style: "cancel"},
//         {
//           text: "Delete",
//           style: "destructive",
//           onPress: async () => {
//             try {
//               await deleteGoal(db, id);
//               Alert.alert("Success", "Goal deleted successfully!");
//               fetchGoalsAndAccounts(); // Refresh list
//               if (editingGoalId === id) {
//                 resetForm(); // Clear form if current edited goal is deleted
//               }
//             } catch (err) {
//               console.error("Error deleting goal:", err);
//               Alert.alert("Error", "Failed to delete goal. Please try again.");
//             }
//           },
//         },
//       ],
//     );
//   };

//   // --- Progress Bar Component ---
//   const ProgressBar = ({
//     progress,
//     color,
//   }: {
//     progress: number;
//     color?: string;
//   }) => {
//     return (
//       <ProgressBarAndroid
//         styleAttr="Horizontal"
//         indeterminate={false}
//         progress={progress}
//         color={color}
//         style={styles.progressBar}
//       />
//     );
//   };

//   if (loading) {
//     return (
//       <ThemedView style={styles.centeredContainer}>
//         <ThemedText>Loading goals...</ThemedText>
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
//         Financial Goals
//       </ThemedText>

//       {/* --- Goal List --- */}
//       <FlatList
//         data={goals}
//         keyExtractor={(item) => item.id.toString()}
//         renderItem={({item}) => {
//           const progress =
//             item.targetAmount > 0
//               ? item.currentAmount || 0 / item.targetAmount
//               : 0;
//           const progressColor = progress >= 1 ? "green" : colors.primary; // Green if completed
//           const targetDateDisplay = item.targetDate
//             ? new Date(item.targetDate).toLocaleDateString()
//             : "N/A";

//           return (
//             <Pressable
//               style={[
//                 styles.goalItem,
//                 {borderColor: colors.border, backgroundColor: colors.card},
//               ]}
//               onPress={() => handleEditPress(item)} // Tapping opens edit modal
//             >
//               <View style={styles.goalContent}>
//                 <ThemedText type="subtitle" style={styles.goalName}>
//                   {item.name}
//                 </ThemedText>
//                 <ThemedText style={styles.goalAmounts}>
//                   NPR {(item.currentAmount ?? 0).toFixed(2)} /{" "}
//                   {item.targetAmount.toFixed(2)}
//                 </ThemedText>
//                 <ProgressBar progress={progress} color={progressColor} />
//                 <ThemedView style={styles.goalDetailsRow}>
//                   <ThemedText type="default">
//                     Target Date: {targetDateDisplay}
//                   </ThemedText>
//                   <ThemedText type="default">
//                     Status: {(item.status ?? "IN_PROGRESS").replace(/_/g, " ")}
//                   </ThemedText>
//                 </ThemedView>
//                 {item.account && (
//                   <ThemedText type="default">
//                     Linked Account: {item.account.name}
//                   </ThemedText>
//                 )}
//               </View>
//               <View style={styles.goalActions}>
//                 {/* <Pressable onPress={() => handleContribute(item.id)} style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}>
//                   <Ionicons name="add-circle-outline" size={24} color={colors.primary} />
//                 </Pressable> */}
//                 <Pressable
//                   onPress={() => handleEditPress(item)}
//                   style={({pressed}) => ({
//                     opacity: pressed ? 0.5 : 1,
//                     marginLeft: 10,
//                   })}>
//                   <Ionicons
//                     name="pencil-outline"
//                     size={24}
//                     color={colors.text}
//                   />
//                 </Pressable>
//                 <Pressable
//                   onPress={() => handleDeleteGoal(item.id)}
//                   style={({pressed}) => ({
//                     opacity: pressed ? 0.5 : 1,
//                     marginLeft: 10,
//                   })}>
//                   <Ionicons name="trash-outline" size={24} color="red" />
//                 </Pressable>
//               </View>
//             </Pressable>
//           );
//         }}
//         ListEmptyComponent={() => (
//           <ThemedText style={styles.emptyText}>
//             No goals found. Click "Add Goal" to create one!
//           </ThemedText>
//         )}
//         style={styles.goalList}
//         contentContainerStyle={styles.goalListContent}
//       />

//       {/* --- Add New Goal Button (Fixed at Bottom) --- */}
//       <View style={styles.addButtonContainer}>
//         <Button
//           title="Add New Goal"
//           onPress={() => {
//             resetForm(); // Reset form for new entry
//             setModalVisible(true);
//           }}
//         />
//       </View>

//       {/* --- Add/Edit Goal Modal --- */}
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
//                 {isEditing ? "Edit Goal" : "Add New Goal"}
//               </ThemedText>
//               <Button
//                 title="Cancel"
//                 onPress={() => setModalVisible(false)}
//                 color={colors.text}
//               />
//             </ThemedView>

//             {accounts.length === 0 && (
//               <View style={styles.centeredContainer}>
//                 <ThemedText>No accounts found.</ThemedText>
//                 <ThemedText>
//                   Please add at least one account before creating a goal.
//                 </ThemedText>
//                 {/* Add button to navigate to accounts page */}
//               </View>
//             )}

//             {/* Goal Name */}
//             <ThemedText style={styles.label}>Goal Name:</ThemedText>
//             <TextInput
//               placeholder="e.g., Save for new Laptop"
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

//             {/* Target Amount */}
//             <ThemedText style={styles.label}>Target Amount:</ThemedText>
//             <TextInput
//               placeholder="0.00"
//               placeholderTextColor={colors.text}
//               value={targetAmount}
//               onChangeText={setTargetAmount}
//               keyboardType="numeric"
//               style={[
//                 styles.input,
//                 {
//                   borderColor: colors.border,
//                   backgroundColor: colors.card,
//                   color: colors.text,
//                 },
//               ]}
//             />

//             {/* Current Amount (Editable in edit mode or for initial setup) */}
//             {isEditing && (
//               <>
//                 <ThemedText style={styles.label}>Current Amount:</ThemedText>
//                 <TextInput
//                   placeholder="0.00"
//                   placeholderTextColor={colors.text}
//                   value={currentAmount}
//                   onChangeText={setCurrentAmount}
//                   keyboardType="numeric"
//                   style={[
//                     styles.input,
//                     {
//                       borderColor: colors.border,
//                       backgroundColor: colors.card,
//                       color: colors.text,
//                     },
//                   ]}
//                 />
//               </>
//             )}

//             {/* Target Date */}
//             <ThemedText style={styles.label}>Target Date:</ThemedText>
//             <TouchableOpacity
//               onPress={() => setShowDatePicker(true)}
//               style={[
//                 styles.datePickerButton,
//                 {borderColor: colors.border, backgroundColor: colors.card},
//               ]}>
//               <ThemedText style={{color: colors.text}}>
//                 {targetDate.toLocaleDateString()}
//               </ThemedText>
//             </TouchableOpacity>
//             {showDatePicker && (
//               <DateTimePicker
//                 value={targetDate}
//                 mode="date"
//                 display="default"
//                 onChange={onDateChange}
//               />
//             )}

//             {/* Status Picker */}
//             <ThemedText style={styles.label}>Status:</ThemedText>
//             <Picker
//               selectedValue={status}
//               onValueChange={(itemValue) =>
//                 setStatus(itemValue as Goal["status"])
//               }
//               style={[
//                 styles.picker,
//                 {color: colors.text, backgroundColor: colors.card},
//               ]}>
//               <Picker.Item label="In Progress" value="IN_PROGRESS" />
//               <Picker.Item label="Completed" value="COMPLETED" />
//               <Picker.Item label="Paused" value="PAUSED" />
//             </Picker>

//             {/* Linked Account Picker (Optional) */}
//             <ThemedText style={styles.label}>
//               Link to Account (Optional):
//             </ThemedText>
//             <Picker
//               selectedValue={selectedAccountId}
//               onValueChange={(itemValue) =>
//                 setSelectedAccountId(itemValue as string)
//               }
//               style={[
//                 styles.picker,
//                 {color: colors.text, backgroundColor: colors.card},
//               ]}>
//               <Picker.Item label="None" value={null} />
//               {accounts.map((acc) => (
//                 <Picker.Item
//                   key={acc.id}
//                   label={`${acc.name} (NPR ${(acc.balance ?? 0).toFixed(2)})`}
//                   value={acc.id.toString()}
//                 />
//               ))}
//             </Picker>

//             <View style={styles.modalButtonContainer}>
//               <Button
//                 title={isEditing ? "Save Changes" : "Add Goal"}
//                 onPress={handleAddOrUpdateGoal}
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
//   goalList: {
//     flex: 1,
//   },
//   goalListContent: {
//     paddingBottom: 20,
//   },
//   goalItem: {
//     flexDirection: "row",
//     alignItems: "center",
//     padding: 15,
//     marginVertical: 8,
//     borderWidth: 1,
//     borderRadius: 8,
//   },
//   goalContent: {
//     flex: 1,
//   },
//   goalName: {
//     fontSize: 18,
//     fontWeight: "bold",
//     marginBottom: 5,
//   },
//   goalAmounts: {
//     fontSize: 16,
//     marginBottom: 5,
//   },
//   progressBar: {
//     height: 10,
//     width: "100%",
//     marginVertical: 5,
//   },
//   goalDetailsRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     marginTop: 5,
//   },
//   goalActions: {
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
//   picker: {
//     width: "100%",
//     padding: 0,
//     height: Platform.OS === "ios" ? 150 : 50, // iOS picker takes more vertical space
//   },
//   datePickerButton: {
//     padding: 12,
//     borderWidth: 1,
//     borderRadius: 8,
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     height: 50,
//   },
//   modalButtonContainer: {
//     marginTop: 30,
//     marginBottom: 20,
//   },
// });




// app/(main_app)/(tabs)/goals.tsx
import { useAuth } from "@/src/context/auth";
import {
  addGoal,
  deleteGoal,
  getAccountsForUser,
  getGoalsForUser,
  GoalWithAccount,
  updateGoal,
} from "@/src/db/GoalOperations";
import { useDrizzle } from "@/src/db/client";
import { Account, Goal } from "@/src/db/schema";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Picker } from "@react-native-picker/picker";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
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

// ─── THEME ───────────────────────────────────────────────────────────────────
const C = {
  bg: "#FFFFFF",
  surface: "#F9F9F9",
  surfaceAlt: "#F2F2F2",
  border: "#E8E8E8",
  borderDark: "#D0D0D0",
  black: "#0A0A0A",
  gray1: "#3A3A3A",
  gray2: "#6B6B6B",
  gray3: "#9B9B9B",
  gray4: "#C8C8C8",
  green: "#16A34A",
  red: "#DC2626",
  amber: "#D97706",
  textPrimary: "#0A0A0A",
  textSecondary: "#6B6B6B",
  textMuted: "#9B9B9B",
};

const STATUS_CONFIG: Record<string, { color: string; label: string }> = {
  IN_PROGRESS: { color: C.black, label: "Active" },
  COMPLETED: { color: C.green, label: "Done" },
  PAUSED: { color: C.gray3, label: "Paused" },
};

// ─── PROGRESS BAR ────────────────────────────────────────────────────────────
function AnimatedBar({ progress, color }: { progress: number; color: string }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(anim, { toValue: Math.min(progress, 1), useNativeDriver: false, tension: 60, friction: 9 }).start();
  }, [progress]);
  return (
    <View style={barStyles.bg}>
      <Animated.View style={[barStyles.fill, { backgroundColor: color, width: anim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />
    </View>
  );
}
const barStyles = StyleSheet.create({
  bg: { height: 5, backgroundColor: C.border, borderRadius: 3, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3 },
});

export default function GoalsScreen() {
  const db = useDrizzle();
  const { user } = useAuth();

  const [goals, setGoals] = useState<GoalWithAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [currentAmount, setCurrentAmount] = useState("");
  const [targetDate, setTargetDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [status, setStatus] = useState<Goal["status"]>("IN_PROGRESS");
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<number | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);

  const fetchGoalsAndAccounts = useCallback(async () => {
    if (!user?.id) { setLoading(false); return; }
    try {
      setLoading(true);
      const [fetchedGoals, fetchedAccounts] = await Promise.all([
        getGoalsForUser(db, user.id),
        getAccountsForUser(db, user.id),
      ]);
      setGoals(fetchedGoals);
      setAccounts(fetchedAccounts);
      if (fetchedAccounts.length > 0 && selectedAccountId === null) {
        setSelectedAccountId(fetchedAccounts[0].id.toString());
      }
      setError(null);
    } catch (err) {
      setError("Failed to load goals or accounts.");
    } finally {
      setLoading(false);
    }
  }, [db, user, selectedAccountId]);

  useEffect(() => { fetchGoalsAndAccounts(); }, [fetchGoalsAndAccounts, isModalVisible]);

  const resetForm = useCallback(() => {
    setName(""); setTargetAmount(""); setCurrentAmount(""); setTargetDate(new Date()); setStatus("IN_PROGRESS");
    setSelectedAccountId(accounts.length > 0 ? accounts[0].id.toString() : null);
    setIsEditing(false); setEditingGoalId(null);
  }, [accounts]);

  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === "ios");
    setTargetDate(selectedDate || targetDate);
  };

  const handleAddOrUpdateGoal = async () => {
    if (!user?.id) { Alert.alert("Error", "User not logged in."); return; }
    if (!name.trim() || !targetAmount.trim() || isNaN(parseFloat(targetAmount))) {
      Alert.alert("Error", "Please fill in a valid Goal Name and Target Amount."); return;
    }
    const parsedTargetAmount = parseFloat(targetAmount);
    const parsedCurrentAmount = parseFloat(currentAmount) || 0;
    if (parsedTargetAmount <= 0) { Alert.alert("Error", "Target amount must be positive."); return; }
    if (parsedCurrentAmount < 0) { Alert.alert("Error", "Current amount cannot be negative."); return; }
    const goalData: Omit<Goal, "id" | "userId" | "createdAt" | "updatedAt" | "deletedAt"> = {
      name: name.trim(), targetAmount: parsedTargetAmount, currentAmount: parsedCurrentAmount,
      targetDate, status, accountId: selectedAccountId ? parseInt(selectedAccountId) : null,
    };
    try {
      if (isEditing && editingGoalId !== null) {
        await updateGoal(db, editingGoalId, goalData);
        Alert.alert("Success", "Goal updated!");
      } else {
        await addGoal(db, user.id, goalData);
        Alert.alert("Success", "Goal added!");
      }
      setModalVisible(false); resetForm(); fetchGoalsAndAccounts();
    } catch (err: any) {
      if (err.message?.includes("UNIQUE constraint failed")) Alert.alert("Error", "A goal with this name already exists.");
      else Alert.alert("Error", `Failed to ${isEditing ? "update" : "add"} goal.`);
    }
  };

  const handleEditPress = (goal: GoalWithAccount) => {
    setName(goal.name); setTargetAmount(goal.targetAmount.toString());
    setCurrentAmount((goal.currentAmount ?? 0).toString());
    setTargetDate(new Date(goal.targetDate || Date.now()));
    setStatus(goal.status); setSelectedAccountId(goal.accountId ? goal.accountId.toString() : null);
    setIsEditing(true); setEditingGoalId(goal.id); setModalVisible(true);
  };

  const handleDeleteGoal = async (id: number) => {
    Alert.alert("Delete Goal", "Are you sure? This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive", onPress: async () => {
          try {
            await deleteGoal(db, id);
            fetchGoalsAndAccounts();
            if (editingGoalId === id) resetForm();
          } catch { Alert.alert("Error", "Failed to delete goal."); }
        }
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.centeredContainer}>
        <Ionicons name="trophy-outline" size={32} color={C.gray4} />
        <Text style={styles.centeredText}>Loading goals…</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centeredContainer}>
        <Ionicons name="alert-circle-outline" size={32} color={C.red} />
        <Text style={styles.centeredText}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* ── HEADER ── */}
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>Goals</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => { resetForm(); setModalVisible(true); }}>
          <Ionicons name="add" size={20} color={C.bg} />
          <Text style={styles.addBtnText}>New Goal</Text>
        </TouchableOpacity>
      </View>

      {/* ── LIST ── */}
      <FlatList
        data={goals}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const progress = item.targetAmount > 0 ? (item.currentAmount ?? 0) / item.targetAmount : 0;
          const cfg = STATUS_CONFIG[item.status ?? "IN_PROGRESS"];
          const pct = Math.min(Math.round(progress * 100), 100);
          const targetDateDisplay = item.targetDate ? new Date(item.targetDate).toLocaleDateString("en-NP", { month: "short", day: "numeric", year: "numeric" }) : "No date";
          return (
            <Pressable style={styles.goalCard} onPress={() => handleEditPress(item)}>
              {/* Top row */}
              <View style={styles.goalTop}>
                <View style={styles.goalTitleWrap}>
                  <Text style={styles.goalName} numberOfLines={1}>{item.name}</Text>
                  <View style={[styles.statusBadge, { borderColor: cfg.color }]}>
                    <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
                  </View>
                </View>
                <View style={styles.goalActions}>
                  <TouchableOpacity style={styles.iconBtn} onPress={() => handleEditPress(item)}>
                    <Ionicons name="pencil-outline" size={16} color={C.gray2} />
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.iconBtn, { marginLeft: 6 }]} onPress={() => handleDeleteGoal(item.id)}>
                    <Ionicons name="trash-outline" size={16} color={C.red} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Progress bar */}
              <AnimatedBar progress={progress} color={cfg.color} />

              {/* Amounts */}
              <View style={styles.goalFooter}>
                <Text style={styles.goalCurrent}>Rs. {(item.currentAmount ?? 0).toLocaleString("en-NP")}</Text>
                <Text style={[styles.goalPct, { color: cfg.color }]}>{pct}%</Text>
                <Text style={styles.goalTarget}>Rs. {item.targetAmount.toLocaleString("en-NP")}</Text>
              </View>

              {/* Meta */}
              <View style={styles.goalMeta}>
                <Ionicons name="calendar-outline" size={12} color={C.textMuted} />
                <Text style={styles.goalMetaText}>{targetDateDisplay}</Text>
                {item.account && (
                  <>
                    <View style={styles.metaDot} />
                    <Ionicons name="wallet-outline" size={12} color={C.textMuted} />
                    <Text style={styles.goalMetaText}>{item.account.name}</Text>
                  </>
                )}
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <Ionicons name="trophy-outline" size={40} color={C.gray4} />
            <Text style={styles.emptyTitle}>No goals yet</Text>
            <Text style={styles.emptySubtitle}>Tap New Goal to start saving</Text>
          </View>
        )}
      />

      {/* ── MODAL ── */}
      <Modal animationType="slide" transparent={false} visible={isModalVisible} onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
          <ScrollView style={styles.modalRoot} contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>

            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{isEditing ? "Edit Goal" : "New Goal"}</Text>
              <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={20} color={C.gray1} />
              </TouchableOpacity>
            </View>

            {accounts.length === 0 && (
              <View style={[styles.infoBox, { borderColor: C.amber + "60" }]}>
                <Ionicons name="information-circle-outline" size={16} color={C.amber} />
                <Text style={[styles.infoText, { color: C.amber }]}>No accounts found. Add an account to link goals.</Text>
              </View>
            )}

            <Text style={styles.fieldLabel}>Goal Name</Text>
            <TextInput placeholder="e.g., Save for Laptop" placeholderTextColor={C.gray4} value={name} onChangeText={setName} style={styles.textInput} />

            <Text style={styles.fieldLabel}>Target Amount</Text>
            <TextInput placeholder="0.00" placeholderTextColor={C.gray4} value={targetAmount} onChangeText={setTargetAmount} keyboardType="numeric" style={styles.textInput} />

            {isEditing && (
              <>
                <Text style={styles.fieldLabel}>Current Amount</Text>
                <TextInput placeholder="0.00" placeholderTextColor={C.gray4} value={currentAmount} onChangeText={setCurrentAmount} keyboardType="numeric" style={styles.textInput} />
              </>
            )}

            <Text style={styles.fieldLabel}>Target Date</Text>
            <TouchableOpacity style={styles.dateBtn} onPress={() => setShowDatePicker(true)}>
              <Ionicons name="calendar-outline" size={16} color={C.gray2} />
              <Text style={styles.dateBtnText}>{targetDate.toLocaleDateString()}</Text>
            </TouchableOpacity>
            {showDatePicker && <DateTimePicker value={targetDate} mode="date" display="default" onChange={onDateChange} />}

            <Text style={styles.fieldLabel}>Status</Text>
            <View style={styles.pickerWrap}>
              <Picker selectedValue={status} onValueChange={(v) => setStatus(v as Goal["status"])} style={styles.picker}>
                <Picker.Item label="In Progress" value="IN_PROGRESS" />
                <Picker.Item label="Completed" value="COMPLETED" />
                <Picker.Item label="Paused" value="PAUSED" />
              </Picker>
            </View>

            <Text style={styles.fieldLabel}>Link to Account (Optional)</Text>
            <View style={styles.pickerWrap}>
              <Picker selectedValue={selectedAccountId} onValueChange={(v) => setSelectedAccountId(v as string)} style={styles.picker}>
                <Picker.Item label="None" value={null} />
                {accounts.map((acc) => (
                  <Picker.Item key={acc.id} label={`${acc.name} (Rs. ${(acc.balance ?? 0).toFixed(0)})`} value={acc.id.toString()} />
                ))}
              </Picker>
            </View>

            <TouchableOpacity style={styles.submitBtn} onPress={handleAddOrUpdateGoal}>
              <Text style={styles.submitBtnText}>{isEditing ? "Save Changes" : "Add Goal"}</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  centeredContainer: { flex: 1, justifyContent: "center", alignItems: "center", gap: 10 },
  centeredText: { fontSize: 15, color: C.textSecondary },

  pageHeader: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingTop: 60, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: C.border,
  },
  pageTitle: { fontSize: 24, fontWeight: "800", color: C.textPrimary, letterSpacing: -0.5 },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: C.black, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { fontSize: 14, fontWeight: "600", color: C.bg },

  listContent: { padding: 20, gap: 12, paddingBottom: 40 },

  goalCard: {
    backgroundColor: C.surface, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: C.border, gap: 10,
  },
  goalTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  goalTitleWrap: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  goalName: { fontSize: 15, fontWeight: "700", color: C.textPrimary, flex: 1 },
  statusBadge: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  statusText: { fontSize: 10, fontWeight: "600", letterSpacing: 0.3 },
  goalActions: { flexDirection: "row", marginLeft: 8 },
  iconBtn: { width: 30, height: 30, borderRadius: 8, backgroundColor: C.surfaceAlt, borderWidth: 1, borderColor: C.border, alignItems: "center", justifyContent: "center" },

  goalFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  goalCurrent: { fontSize: 12, color: C.textSecondary, fontWeight: "600" },
  goalPct: { fontSize: 14, fontWeight: "800" },
  goalTarget: { fontSize: 12, color: C.textMuted },

  goalMeta: { flexDirection: "row", alignItems: "center", gap: 4 },
  goalMetaText: { fontSize: 11, color: C.textMuted },
  metaDot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: C.gray4, marginHorizontal: 2 },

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
  pickerWrap: { borderWidth: 1, borderColor: C.border, borderRadius: 12, backgroundColor: C.surface, overflow: "hidden" },
  picker: { height: 50, color: C.textPrimary },
  dateBtn: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, backgroundColor: C.surface },
  dateBtnText: { fontSize: 14, color: C.textPrimary },
  infoBox: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 8 },
  infoText: { fontSize: 13, flex: 1 },
  submitBtn: { marginTop: 28, backgroundColor: C.black, borderRadius: 14, paddingVertical: 15, alignItems: "center" },
  submitBtnText: { fontSize: 15, fontWeight: "700", color: C.bg },
});
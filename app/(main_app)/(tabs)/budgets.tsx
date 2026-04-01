// // app/(main_app)/budgets.tsx
// import { ThemedText } from "@/components/themed-text";
// import { ThemedView } from "@/components/themed-view";
// import { useAuth } from "@/src/context/auth";
// import {
//   addBudget,
//   deleteBudget,
//   getBudgetsForUser,
//   getCategoriesForUser,
//   updateBudget,
// } from "@/src/db/BudgetOperation"; // Assuming all CRUDs are in crudOperations.ts
// import { Ionicons } from "@expo/vector-icons";
// import { Picker } from "@react-native-picker/picker";
// import React, { useCallback, useEffect, useState } from "react";
// import {
//   Alert,
//   Button,
//   FlatList,
//   Platform,
//   Pressable,
//   StyleSheet,
//   TextInput,
// } from "react-native";
// import { useDrizzle } from "../../../src/db/client";
// import { Budget, Category } from "../../../src/db/schema"; // Ensure Budget and Category types are imported

// // Helper to get Nepali month name (you might have a more comprehensive utility)
// const getNepaliMonthName = (monthNumber: number) => {
//   const nepaliMonths = [
//     "Baisakh",
//     "Jestha",
//     "Ashadh",
//     "Shrawan",
//     "Bhadra",
//     "Ashwin",
//     "Kartik",
//     "Mangsir",
//     "Poush",
//     "Magh",
//     "Falgun",
//     "Chaitra",
//   ];
//   return nepaliMonths[monthNumber - 1] || "Unknown";
// };

// // Helper to generate a range of years for the picker
// const generateYearOptions = () => {
//   const currentBsYear = 2080; // Example: Set your current Nepali year
//   const years = [];
//   for (let i = currentBsYear - 5; i <= currentBsYear + 5; i++) {
//     years.push(i);
//   }
//   return years;
// };

// const monthOptions = Array.from({length: 12}, (_, i) => i + 1);
// const yearOptions = generateYearOptions();

// export default function BudgetsScreen() {
//   const db = useDrizzle();
//   const {user} = useAuth();
//   const [budgets, setBudgets] = useState<Budget[]>([]);
//   const [categories, setCategories] = useState<Category[]>([]); // To populate category picker
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);

//   // Form states for Add/Edit Budget
//   const [selectedCategoryId, setSelectedCategoryId] = useState<
//     number | undefined
//   >(undefined);
//   const [budgetAmount, setBudgetAmount] = useState("");
//   const [selectedBsYear, setSelectedBsYear] = useState<number>(yearOptions[5]); // Default to current year
//   const [selectedBsMonth, setSelectedBsMonth] = useState<number>(
//     new Date().getMonth() + 1,
//   ); // Default to current month (JS months are 0-11)

//   const [isEditing, setIsEditing] = useState(false);
//   const [editingBudgetId, setEditingBudgetId] = useState<number | null>(null);

//   const fetchBudgetsAndCategories = useCallback(async () => {
//     if (!user?.id) {
//       setLoading(false);
//       return;
//     }
//     try {
//       setLoading(true);
//       const fetchedBudgets = await getBudgetsForUser(db, user.id);
//       const fetchedCategories = await getCategoriesForUser(db, user.id); // Fetch categories too
//       setBudgets(fetchedBudgets);
//       setCategories(fetchedCategories);
//       setError(null);
//     } catch (err) {
//       console.error("Failed to fetch budgets or categories:", err);
//       setError("Failed to load budgets or categories.");
//     } finally {
//       setLoading(false);
//     }
//   }, [db, user]);

//   useEffect(() => {
//     fetchBudgetsAndCategories();
//   }, [fetchBudgetsAndCategories]);

//   const resetForm = () => {
//     setSelectedCategoryId(undefined);
//     setBudgetAmount("");
//     setSelectedBsYear(yearOptions[5]);
//     setSelectedBsMonth(new Date().getMonth() + 1); // Reset to current month
//     setIsEditing(false);
//     setEditingBudgetId(null);
//   };

//   const handleAddOrUpdateBudget = async () => {
//     if (!user?.id) {
//       Alert.alert("Error", "User not logged in.");
//       return;
//     }
//     if (
//       selectedCategoryId === undefined ||
//       !budgetAmount.trim() ||
//       isNaN(parseFloat(budgetAmount))
//     ) {
//       Alert.alert("Error", "Please fill all fields with valid data.");
//       return;
//     }

//     const amount = parseFloat(budgetAmount);
//     if (amount <= 0) {
//       Alert.alert("Error", "Budget amount must be positive.");
//       return;
//     }

//     const budgetData = {
//       categoryId: selectedCategoryId,
//       bsYear: selectedBsYear,
//       bsMonth: selectedBsMonth,
//       amount: amount,
//     };

//     try {
//       if (isEditing && editingBudgetId !== null) {
//         await updateBudget(db, editingBudgetId, budgetData);
//         Alert.alert("Success", "Budget updated successfully!");
//       } else {
//         await addBudget(db, user.id, budgetData);
//         Alert.alert("Success", "Budget added successfully!");
//       }
//       resetForm();
//       await fetchBudgetsAndCategories(); // Refresh list
//     } catch (err: any) {
//       console.error("Error adding/updating budget:", err);
//       if (err.message && err.message.includes("UNIQUE constraint failed")) {
//         Alert.alert(
//           "Error",
//           "A budget for this category and month/year already exists.",
//         );
//       } else {
//         Alert.alert(
//           "Error",
//           `Failed to ${isEditing ? "update" : "add"} budget. Please try again.`,
//         );
//       }
//     }
//   };

//   const handleEditPress = (budget: Budget) => {
//     setSelectedCategoryId(budget.categoryId);
//     setBudgetAmount(budget.amount.toString());
//     setSelectedBsYear(budget.bsYear);
//     setSelectedBsMonth(budget.bsMonth);
//     setIsEditing(true);
//     setEditingBudgetId(budget.id);
//   };

//   const handleDeleteBudget = async (id: number) => {
//     Alert.alert(
//       "Confirm Delete",
//       "Are you sure you want to delete this budget?",
//       [
//         {text: "Cancel", style: "cancel"},
//         {
//           text: "Delete",
//           style: "destructive",
//           onPress: async () => {
//             try {
//               await deleteBudget(db, id);
//               Alert.alert("Success", "Budget deleted successfully!");
//               await fetchBudgetsAndCategories(); // Refresh list
//               if (editingBudgetId === id) {
//                 // If deleting the currently edited item
//                 resetForm();
//               }
//             } catch (err) {
//               console.error("Error deleting budget:", err);
//               Alert.alert(
//                 "Error",
//                 "Failed to delete budget. Please try again.",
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
//         <ThemedText>Loading budgets...</ThemedText>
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
//         Manage Budgets
//       </ThemedText>

//       {/* Add/Edit Budget Form */}
//       <ThemedView style={styles.formContainer}>
//         <ThemedText type="subtitle" style={styles.formHeader}>
//           {isEditing ? "Edit Budget" : "Add New Budget"}
//         </ThemedText>

//         {/* Category Picker */}
//         <Picker
//           selectedValue={selectedCategoryId}
//           onValueChange={(itemValue) =>
//             setSelectedCategoryId(itemValue as number)
//           }
//           style={styles.picker}
//           itemStyle={styles.pickerItem}>
//           <Picker.Item label="Select Category" value={undefined} />
//           {categories.map((cat) => (
//             <Picker.Item key={cat.id} label={cat.name} value={cat.id} />
//           ))}
//         </Picker>

//         {/* Amount Input */}
//         <TextInput
//           placeholder="Budget Amount"
//           value={budgetAmount}
//           onChangeText={setBudgetAmount}
//           keyboardType="numeric"
//           style={styles.input}
//         />

//         {/* Year and Month Pickers */}
//         <ThemedView style={styles.datePickerRow}>
//           <Picker
//             selectedValue={selectedBsYear}
//             onValueChange={(itemValue) =>
//               setSelectedBsYear(itemValue as number)
//             }
//             style={styles.datePicker}
//             itemStyle={styles.pickerItem}>
//             {yearOptions.map((year) => (
//               <Picker.Item key={year} label={year.toString()} value={year} />
//             ))}
//           </Picker>
//           <Picker
//             selectedValue={selectedBsMonth}
//             onValueChange={(itemValue) =>
//               setSelectedBsMonth(itemValue as number)
//             }
//             style={styles.datePicker}
//             itemStyle={styles.pickerItem}>
//             {monthOptions.map((month) => (
//               <Picker.Item
//                 key={month}
//                 label={getNepaliMonthName(month)}
//                 value={month}
//               />
//             ))}
//           </Picker>
//         </ThemedView>

//         <Button
//           title={isEditing ? "Save Changes" : "Add Budget"}
//           onPress={handleAddOrUpdateBudget}
//         />
//         {isEditing && (
//           <ThemedView style={styles.cancelButtonContainer}>
//             <Button title="Cancel Edit" onPress={resetForm} color="orange" />
//           </ThemedView>
//         )}
//       </ThemedView>

//       {/* Budget List */}
//       <FlatList
//         data={budgets}
//         keyExtractor={(item) => item.id.toString()}
//         renderItem={({item}) => (
//           <Pressable style={styles.budgetItem}>
//             <ThemedView style={styles.budgetItemContent}>
//               <ThemedView>
//                 {/* Use item.category?.name because it's eagerly loaded by getBudgetsForUser */}
//                 <ThemedText type="subtitle" style={styles.budgetName}>
//                   {item.category?.name || "Uncategorized"}
//                 </ThemedText>
//                 <ThemedText style={styles.budgetPeriod}>
//                   {getNepaliMonthName(item.bsMonth)} {item.bsYear}
//                 </ThemedText>
//               </ThemedView>
//               <ThemedView style={styles.budgetDetails}>
//                 <ThemedText type="defaultSemiBold">
//                   NPR {item.amount.toFixed(2)}
//                 </ThemedText>
//                 <ThemedView style={styles.budgetActions}>
//                   <Pressable
//                     onPress={() => handleEditPress(item)}
//                     style={({pressed}) => ({opacity: pressed ? 0.5 : 1})}>
//                     <Ionicons name="pencil-outline" size={20} color="blue" />
//                   </Pressable>
//                   <Pressable
//                     onPress={() => handleDeleteBudget(item.id)}
//                     style={({pressed}) => ({
//                       opacity: pressed ? 0.5 : 1,
//                       marginLeft: 10,
//                     })}>
//                     <Ionicons name="trash-outline" size={20} color="red" />
//                   </Pressable>
//                 </ThemedView>
//               </ThemedView>
//             </ThemedView>
//           </Pressable>
//         )}
//         ListEmptyComponent={() => (
//           <ThemedText style={styles.emptyText}>
//             No budgets found. Add one above!
//           </ThemedText>
//         )}
//         style={styles.budgetList}
//       />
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
//   },
//   header: {
//     textAlign: "center",
//     marginBottom: 20,
//   },
//   formContainer: {
//     padding: 16,
//     borderWidth: 1,
//     borderRadius: 8,
//     marginBottom: 20,
//     // Add thematic styling for background/border if not handled by ThemedView
//   },
//   formHeader: {
//     marginBottom: 10,
//     textAlign: "center",
//   },
//   input: {
//     width: "100%",
//     marginVertical: 8,
//     padding: 10,
//     borderWidth: 1,
//     borderRadius: 5,
//     backgroundColor: Platform.OS === "ios" ? "#f0f0f0" : "#fff", // Better contrast for iOS
//   },
//   picker: {
//     width: "100%",
//     marginVertical: 8,
//     height: Platform.OS === "ios" ? 150 : 50, // More space for iOS picker
//     // Ensure text color aligns with theme
//   },
//   pickerItem: {
//     height: Platform.OS === "ios" ? 150 : undefined, // Necessary for iOS to show full items
//     // Ensure text color aligns with theme
//   },
//   datePickerRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     marginVertical: 8,
//   },
//   datePicker: {
//     flex: 1,
//     height: Platform.OS === "ios" ? 150 : 50,
//     // Ensure text color aligns with theme
//   },
//   cancelButtonContainer: {
//     marginTop: 10,
//   },
//   budgetList: {
//     flex: 1,
//   },
//   budgetItem: {
//     padding: 15,
//     marginVertical: 8,
//     borderWidth: 1,
//     borderRadius: 8,
//     // Add thematic styling for background/border if not handled by ThemedView
//   },
//   budgetItemContent: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//   },
//   budgetName: {
//     fontSize: 18,
//   },
//   budgetPeriod: {
//     fontSize: 14,
//     color: "gray", // Thematic grey
//   },
//   budgetDetails: {
//     flexDirection: "row",
//     alignItems: "center",
//   },
//   budgetActions: {
//     flexDirection: "row",
//     marginLeft: 15,
//   },
//   emptyText: {
//     textAlign: "center",
//     marginTop: 20,
//     fontStyle: "italic",
//   },
// });


// app/(main_app)/(tabs)/budgets.tsx
import { useAuth } from "@/src/context/auth";
import {
  addBudget,
  deleteBudget,
  getBudgetsForUser,
  getCategoriesForUser,
  updateBudget,
} from "@/src/db/BudgetOperation";
import { Ionicons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { useDrizzle } from "../../../src/db/client";
import { Budget, Category } from "../../../src/db/schema";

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

const getNepaliMonthName = (monthNumber: number) => {
  const nepaliMonths = ["Baisakh", "Jestha", "Ashadh", "Shrawan", "Bhadra", "Ashwin", "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra"];
  return nepaliMonths[monthNumber - 1] || "Unknown";
};

const generateYearOptions = () => {
  const currentBsYear = 2080;
  const years = [];
  for (let i = currentBsYear - 5; i <= currentBsYear + 5; i++) years.push(i);
  return years;
};

const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1);
const yearOptions = generateYearOptions();

// ─── ANIMATED BAR ────────────────────────────────────────────────────────────
function AnimatedBar({ pct, color }: { pct: number; color: string }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(anim, { toValue: Math.min(pct / 100, 1), useNativeDriver: false, tension: 60, friction: 9 }).start();
  }, [pct]);
  return (
    <View style={{ height: 5, backgroundColor: C.border, borderRadius: 3, overflow: "hidden", marginVertical: 6 }}>
      <Animated.View style={{ height: "100%", borderRadius: 3, backgroundColor: color, width: anim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }} />
    </View>
  );
}

export default function BudgetsScreen() {
  const db = useDrizzle();
  const { user } = useAuth();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | undefined>(undefined);
  const [budgetAmount, setBudgetAmount] = useState("");
  const [selectedBsYear, setSelectedBsYear] = useState<number>(yearOptions[5]);
  const [selectedBsMonth, setSelectedBsMonth] = useState<number>(new Date().getMonth() + 1);
  const [isEditing, setIsEditing] = useState(false);
  const [editingBudgetId, setEditingBudgetId] = useState<number | null>(null);

  const fetchBudgetsAndCategories = useCallback(async () => {
    if (!user?.id) { setLoading(false); return; }
    try {
      setLoading(true);
      const [fetchedBudgets, fetchedCategories] = await Promise.all([
        getBudgetsForUser(db, user.id),
        getCategoriesForUser(db, user.id),
      ]);
      setBudgets(fetchedBudgets);
      setCategories(fetchedCategories);
      setError(null);
    } catch (err) {
      setError("Failed to load budgets or categories.");
    } finally {
      setLoading(false);
    }
  }, [db, user]);

  useEffect(() => { fetchBudgetsAndCategories(); }, [fetchBudgetsAndCategories]);

  const resetForm = () => {
    setSelectedCategoryId(undefined); setBudgetAmount("");
    setSelectedBsYear(yearOptions[5]); setSelectedBsMonth(new Date().getMonth() + 1);
    setIsEditing(false); setEditingBudgetId(null); setShowForm(false);
  };

  const handleAddOrUpdateBudget = async () => {
    if (!user?.id) { Alert.alert("Error", "User not logged in."); return; }
    if (selectedCategoryId === undefined || !budgetAmount.trim() || isNaN(parseFloat(budgetAmount))) {
      Alert.alert("Error", "Please fill all fields with valid data."); return;
    }
    const amount = parseFloat(budgetAmount);
    if (amount <= 0) { Alert.alert("Error", "Budget amount must be positive."); return; }
    const budgetData = { categoryId: selectedCategoryId, bsYear: selectedBsYear, bsMonth: selectedBsMonth, amount };
    try {
      if (isEditing && editingBudgetId !== null) {
        await updateBudget(db, editingBudgetId, budgetData);
        Alert.alert("Success", "Budget updated!");
      } else {
        await addBudget(db, user.id, budgetData);
        Alert.alert("Success", "Budget added!");
      }
      resetForm();
      await fetchBudgetsAndCategories();
    } catch (err: any) {
      if (err.message?.includes("UNIQUE constraint failed")) Alert.alert("Error", "A budget for this category and month already exists.");
      else Alert.alert("Error", `Failed to ${isEditing ? "update" : "add"} budget.`);
    }
  };

  const handleEditPress = (budget: Budget) => {
    setSelectedCategoryId(budget.categoryId); setBudgetAmount(budget.amount.toString());
    setSelectedBsYear(budget.bsYear); setSelectedBsMonth(budget.bsMonth);
    setIsEditing(true); setEditingBudgetId(budget.id); setShowForm(true);
  };

  const handleDeleteBudget = async (id: number) => {
    Alert.alert("Delete Budget", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive", onPress: async () => {
          try {
            await deleteBudget(db, id);
            await fetchBudgetsAndCategories();
            if (editingBudgetId === id) resetForm();
          } catch { Alert.alert("Error", "Failed to delete budget."); }
        }
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.centeredContainer}>
        <Ionicons name="pie-chart-outline" size={32} color={C.gray4} />
        <Text style={styles.centeredText}>Loading budgets…</Text>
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
        <Text style={styles.pageTitle}>Budgets</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => { resetForm(); setShowForm(true); }}>
          <Ionicons name="add" size={20} color={C.bg} />
          <Text style={styles.addBtnText}>New</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={budgets}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={showForm ? (
          <View style={styles.formCard}>
            {/* Form header */}
            <View style={styles.formCardHeader}>
              <Text style={styles.formCardTitle}>{isEditing ? "Edit Budget" : "New Budget"}</Text>
              <TouchableOpacity onPress={resetForm}>
                <Ionicons name="close" size={20} color={C.gray2} />
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Category</Text>
            <View style={styles.pickerWrap}>
              <Picker selectedValue={selectedCategoryId} onValueChange={(v) => setSelectedCategoryId(v as number)} style={styles.picker}>
                <Picker.Item label="Select Category" value={undefined} />
                {categories.map((cat) => <Picker.Item key={cat.id} label={cat.name} value={cat.id} />)}
              </Picker>
            </View>

            <Text style={styles.fieldLabel}>Amount</Text>
            <TextInput
              placeholder="Budget Amount" placeholderTextColor={C.gray4}
              value={budgetAmount} onChangeText={setBudgetAmount} keyboardType="numeric"
              style={styles.textInput}
            />

            <Text style={styles.fieldLabel}>Period</Text>
            <View style={styles.periodRow}>
              <View style={[styles.pickerWrap, { flex: 1 }]}>
                <Picker selectedValue={selectedBsYear} onValueChange={(v) => setSelectedBsYear(v as number)} style={styles.picker}>
                  {yearOptions.map((y) => <Picker.Item key={y} label={y.toString()} value={y} />)}
                </Picker>
              </View>
              <View style={{ width: 10 }} />
              <View style={[styles.pickerWrap, { flex: 1.4 }]}>
                <Picker selectedValue={selectedBsMonth} onValueChange={(v) => setSelectedBsMonth(v as number)} style={styles.picker}>
                  {monthOptions.map((m) => <Picker.Item key={m} label={getNepaliMonthName(m)} value={m} />)}
                </Picker>
              </View>
            </View>

            <TouchableOpacity style={styles.submitBtn} onPress={handleAddOrUpdateBudget}>
              <Text style={styles.submitBtnText}>{isEditing ? "Save Changes" : "Add Budget"}</Text>
            </TouchableOpacity>
            {isEditing && (
              <TouchableOpacity style={styles.cancelBtn} onPress={resetForm}>
                <Text style={styles.cancelBtnText}>Cancel Edit</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : null}
        renderItem={({ item }) => {
          const catName = (item as any).category?.name || categories.find(c => c.id === item.categoryId)?.name || "Uncategorized";
          return (
            <Pressable style={styles.budgetCard} onPress={() => handleEditPress(item)}>
              <View style={styles.budgetCardTop}>
                <View style={styles.budgetCardLeft}>
                  <Text style={styles.budgetCatName} numberOfLines={1}>{catName}</Text>
                  <Text style={styles.budgetPeriod}>{getNepaliMonthName(item.bsMonth)} {item.bsYear}</Text>
                </View>
                <View style={styles.budgetCardRight}>
                  <Text style={styles.budgetAmt}>Rs. {item.amount.toLocaleString("en-NP")}</Text>
                  <View style={styles.budgetActions}>
                    <TouchableOpacity style={styles.iconBtn} onPress={() => handleEditPress(item)}>
                      <Ionicons name="pencil-outline" size={14} color={C.gray2} />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.iconBtn, { marginLeft: 6 }]} onPress={() => handleDeleteBudget(item.id)}>
                      <Ionicons name="trash-outline" size={14} color={C.red} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
              {/* Static bar at 0 — real spent comes from transactions query in home */}
              <AnimatedBar pct={0} color={C.black} />
            </Pressable>
          );
        }}
        ListEmptyComponent={!showForm ? (
          <View style={styles.emptyState}>
            <Ionicons name="pie-chart-outline" size={40} color={C.gray4} />
            <Text style={styles.emptyTitle}>No budgets yet</Text>
            <Text style={styles.emptySubtitle}>Tap New to create your first budget</Text>
          </View>
        ) : null}
      />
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

  // Form card (inline at top of list)
  formCard: { backgroundColor: C.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.border, marginBottom: 12 },
  formCardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  formCardTitle: { fontSize: 17, fontWeight: "700", color: C.textPrimary },

  fieldLabel: { fontSize: 12, fontWeight: "600", color: C.textMuted, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 6, marginTop: 14 },
  textInput: { borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: C.textPrimary, backgroundColor: C.bg },
  pickerWrap: { borderWidth: 1, borderColor: C.border, borderRadius: 12, backgroundColor: C.bg, overflow: "hidden" },
  picker: { height: 50, color: C.textPrimary },
  periodRow: { flexDirection: "row" },
  submitBtn: { marginTop: 16, backgroundColor: C.black, borderRadius: 12, paddingVertical: 13, alignItems: "center" },
  submitBtnText: { fontSize: 14, fontWeight: "700", color: C.bg },
  cancelBtn: { marginTop: 8, borderRadius: 12, paddingVertical: 11, alignItems: "center", borderWidth: 1, borderColor: C.borderDark },
  cancelBtnText: { fontSize: 14, color: C.gray1, fontWeight: "600" },

  // Budget cards
  budgetCard: { backgroundColor: C.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.border },
  budgetCardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  budgetCardLeft: { flex: 1 },
  budgetCatName: { fontSize: 15, fontWeight: "700", color: C.textPrimary, marginBottom: 3 },
  budgetPeriod: { fontSize: 12, color: C.textMuted },
  budgetCardRight: { alignItems: "flex-end", gap: 8 },
  budgetAmt: { fontSize: 15, fontWeight: "800", color: C.textPrimary },
  budgetActions: { flexDirection: "row" },
  iconBtn: { width: 28, height: 28, borderRadius: 7, backgroundColor: C.surfaceAlt, borderWidth: 1, borderColor: C.border, alignItems: "center", justifyContent: "center" },

  emptyState: { alignItems: "center", paddingVertical: 60, gap: 10 },
  emptyTitle: { fontSize: 16, fontWeight: "600", color: C.gray2 },
  emptySubtitle: { fontSize: 13, color: C.textMuted },
});
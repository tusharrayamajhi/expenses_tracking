
// // app/(main_app)/(tabs)/transactions.tsx (Updated for Contacts & Debt Management)

// import { ThemedText } from "@/components/themed-text";
// import { ThemedView } from "@/components/themed-view";
// import { useAuth } from "@/src/context/auth";
// import {
//   addTransaction,
//   BudgetWithCategory,
//   getAccountsForUser,
//   getBudgetsForUser,
//   getCategoriesForUser,
//   getContactsForUser,
//   getGoalsForUser,
//   getSpentAmountForCategoryAndPeriod,
//   getTransactionsForUser,
//   GoalWithAccount, // <--- NEW: Import getContactsForUser
//   TransactionWithDetails,
// } from "@/src/db/TransationOperations";
// import { useDrizzle } from "@/src/db/client";
// import * as schema from "@/src/db/schema"; // Import schema namespace for type references
// import { Account, Category, Contact } from "@/src/db/schema"; // <--- NEW: Import Contact type
// import {
//   formatBsDate,
//   getNepaliMonthName,
//   toNepaliDate,
// } from "@/utils/dateUtils";
// import { Ionicons } from "@expo/vector-icons";
// import DateTimePicker from "@react-native-community/datetimepicker";
// import { Picker } from "@react-native-picker/picker";
// import { useTheme } from "@react-navigation/native";
// import { router } from "expo-router";
// import React, { useCallback, useEffect, useState } from "react";
// import {
//   Alert,
//   Button,
//   FlatList,
//   KeyboardAvoidingView,
//   Modal,
//   Platform,
//   Pressable,
//   ScrollView,
//   StyleSheet,
//   TextInput,
//   TouchableOpacity,
//   View,
// } from "react-native";

// export default function TransactionsScreen() {
//   const db = useDrizzle();
//   const { user } = useAuth();
//   const { colors } = useTheme();

//   // --- State for Transaction List ---
//   const [transactions, setTransactions] = useState<TransactionWithDetails[]>(
//     [],
//   );
//   const [loadingTransactions, setLoadingTransactions] = useState(true);
//   const [errorTransactions, setErrorTransactions] = useState<string | null>(
//     null,
//   );

//   // --- State for Add Transaction Modal Form ---
//   const [isAddModalVisible, setAddModalVisible] = useState(false);
//   const [amount, setAmount] = useState("");
//   const [description, setDescription] = useState("");
//   const [type, setType] = useState<
//     "INCOME" | "EXPENSE" | "TRANSFER" | "LENT" | "BORROWED" | "DEBT_REPAYMENT"
//   >("EXPENSE");
//   const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
//     null,
//   ); // Source account
//   const [selectedToAccountId, setSelectedToAccountId] = useState<string | null>(
//     null,
//   ); // Destination account for Transfers
//   const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
//     null,
//   );
//   const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
//   const [selectedContactId, setSelectedContactId] = useState<string | null>(
//     null,
//   ); // <--- NEW: State for selected Contact
//   const [date, setDate] = useState(new Date());
//   const [showDatePicker, setShowDatePicker] = useState(false);

//   // --- State for Accounts, Categories, Goals, and Contacts (fetched once for the form) ---
//   const [accounts, setAccounts] = useState<Account[]>([]);
//   const [categories, setCategories] = useState<Category[]>([]);
//   const [goals, setGoals] = useState<GoalWithAccount[]>([]);
//   const [contacts, setContacts] = useState<Contact[]>([]); // <--- NEW: State for contacts
//   const [loadingFormDependencies, setLoadingFormDependencies] = useState(true);

//   // --- State for Budget Feedback ---
//   const [currentBudget, setCurrentBudget] = useState<BudgetWithCategory | null>(
//     null,
//   );
//   const [currentSpent, setCurrentSpent] = useState<number>(0);
//   const [budgetFeedbackLoading, setBudgetFeedbackLoading] = useState(false);

//   // --- Fetch Transactions for List ---
//   const fetchTransactions = useCallback(async () => {
//     if (!user?.id) {
//       setLoadingTransactions(false);
//       return;
//     }
//     try {
//       setLoadingTransactions(true);
//       const fetchedTransactions = await getTransactionsForUser(db, user.id);
//       setTransactions(fetchedTransactions);
//       setErrorTransactions(null);
//     } catch (err) {
//       console.error("Failed to fetch transactions:", err);
//       setErrorTransactions("Failed to load transactions.");
//     } finally {
//       setLoadingTransactions(false);
//     }
//   }, [db, user]);

//   useEffect(() => {
//     fetchTransactions();
//   }, [fetchTransactions, isAddModalVisible]);

//   // --- Fetch Accounts, Categories, Goals, and Contacts for Modal Form ---
//   const loadFormDependencies = useCallback(async () => {
//     if (!user?.id) {
//       setLoadingFormDependencies(false);
//       return;
//     }
//     try {
//       setLoadingFormDependencies(true);
//       const [
//         fetchedAccounts,
//         fetchedCategories,
//         fetchedGoals,
//         fetchedContacts,
//       ] = await Promise.all([
//         // <--- UPDATED: Fetch contacts too
//         getAccountsForUser(db, user.id),
//         getCategoriesForUser(db, user.id),
//         getGoalsForUser(db, user.id),
//         getContactsForUser(db, user.id), // <--- NEW: Fetch contacts
//       ]);
//       setAccounts(fetchedAccounts);
//       setCategories(fetchedCategories);
//       setGoals(fetchedGoals);
//       setContacts(fetchedContacts); // <--- NEW: Set contacts state

//       // Set initial defaults if not already set
//       if (fetchedAccounts.length > 0) {
//         if (!selectedAccountId)
//           setSelectedAccountId(fetchedAccounts[0].id.toString());
//         if (!selectedToAccountId)
//           setSelectedToAccountId(fetchedAccounts[0].id.toString()); // Default to same, user will change
//       } else {
//         setSelectedAccountId(null);
//         setSelectedToAccountId(null);
//       }

//       // Set default expense category if available
//       if (fetchedCategories.length > 0) {
//         if (!selectedCategoryId) {
//           const defaultExpenseCategory = fetchedCategories.find(
//             (cat) => cat.type === "EXPENSE",
//           );
//           setSelectedCategoryId(
//             defaultExpenseCategory
//               ? defaultExpenseCategory.id.toString()
//               : fetchedCategories[0].id.toString(),
//           );
//         }
//       } else {
//         setSelectedCategoryId(null);
//       }
//       // No default selectedGoalId or selectedContactId, leave as null for optional selection
//     } catch (err) {
//       console.error("Error loading transaction form dependencies:", err);
//       Alert.alert(
//         "Error",
//         "Failed to load accounts, categories, goals, or contacts for the form.",
//       );
//     } finally {
//       setLoadingFormDependencies(false);
//     }
//   }, [db, user, selectedAccountId, selectedCategoryId, selectedToAccountId]);

//   useEffect(() => {
//     // Only load these if the modal is visible and dependencies haven't been loaded yet or are stale
//     if (
//       isAddModalVisible &&
//       (accounts.length === 0 ||
//         categories.length === 0 ||
//         goals.length === 0 ||
//         contacts.length === 0)
//     ) {
//       loadFormDependencies();
//     }
//   }, [
//     isAddModalVisible,
//     accounts.length,
//     categories.length,
//     goals.length,
//     contacts.length,
//     loadFormDependencies,
//   ]);

//   // --- Date Picker Handlers ---
//   const onDateChange = (event: any, selectedDate?: Date) => {
//     const currentDate = selectedDate || date;
//     setShowDatePicker(Platform.OS === "ios");
//     setDate(currentDate);
//   };

//   // --- Reset Form Fields ---
//   const resetForm = useCallback(() => {
//     setAmount("");
//     setDescription("");
//     setType("EXPENSE");
//     setDate(new Date());

//     if (accounts.length > 0) {
//       setSelectedAccountId(accounts[0].id.toString());
//       setSelectedToAccountId(accounts[0].id.toString());
//     } else {
//       setSelectedAccountId(null);
//       setSelectedToAccountId(null);
//     }

//     if (categories.length > 0) {
//       const defaultExpenseCategory = categories.find(
//         (cat) => cat.type === "EXPENSE",
//       );
//       setSelectedCategoryId(
//         defaultExpenseCategory
//           ? defaultExpenseCategory.id.toString()
//           : categories[0].id.toString(),
//       );
//     } else {
//       setSelectedCategoryId(null);
//     }
//     setSelectedGoalId(null);
//     setSelectedContactId(null); // <--- NEW: Reset selected contact
//   }, [accounts, categories]);

//   // --- Fetch Budget Feedback Effect ---
//   useEffect(() => {
//     async function fetchBudgetFeedback() {
//       // Budget feedback is only for 'EXPENSE' type and with a category
//       if (!user?.id || !selectedCategoryId || type !== "EXPENSE") {
//         setCurrentBudget(null);
//         setCurrentSpent(0);
//         return;
//       }

//       setBudgetFeedbackLoading(true);
//       try {
//         const selectedGregorianDate = new Date(date);
//         const nepaliCurrentDate = toNepaliDate(selectedGregorianDate);
//         const bsYear = nepaliCurrentDate.getYear();
//         const bsMonth = nepaliCurrentDate.getMonth() + 1;

//         const budgetsForMonth = await getBudgetsForUser(
//           db,
//           user.id,
//           bsYear,
//           bsMonth,
//         );
//         const relevantBudget = budgetsForMonth.find(
//           (b) => b.categoryId === parseInt(selectedCategoryId!),
//         );

//         if (relevantBudget) {
//           setCurrentBudget(relevantBudget);
//           const spent = await getSpentAmountForCategoryAndPeriod(
//             db,
//             user.id,
//             parseInt(selectedCategoryId!),
//             bsYear,
//             bsMonth,
//           );
//           setCurrentSpent(spent);
//         } else {
//           setCurrentBudget(null);
//           setCurrentSpent(0);
//         }
//       } catch (err) {
//         console.error("Error fetching budget feedback:", err);
//         setCurrentBudget(null);
//         setCurrentSpent(0);
//       } finally {
//         setBudgetFeedbackLoading(false);
//       }
//     }

//     if (isAddModalVisible) {
//       fetchBudgetFeedback();
//     }
//   }, [user, db, selectedCategoryId, date, type, isAddModalVisible]);

//   // --- Add Transaction Handler ---
//   const handleAddTransaction = async () => {
//     if (!user?.id || !selectedAccountId || !amount.trim()) {
//       Alert.alert(
//         "Error",
//         "Please fill all required fields (Account, Amount).",
//       );
//       return;
//     }
//     const parsedAmount = parseFloat(amount);
//     if (isNaN(parsedAmount) || parsedAmount <= 0) {
//       Alert.alert("Error", "Please enter a valid amount.");
//       return;
//     }

//     // Prepare common date fields
//     const nepaliDate = toNepaliDate(date);
//     const bsDateString = formatBsDate(nepaliDate);
//     const bsYear = nepaliDate.getYear();
//     const bsMonth = nepaliDate.getMonth() + 1;

//     // Construct transaction data based on type, handling optional/required fields
//     const transactionData: Omit<
//       schema.Transaction,
//       | "id"
//       | "userId"
//       | "createdAt"
//       | "updatedAt"
//       | "deletedAt"
//       | "isSplit"
//       | "tags"
//       | "attachmentUrl"
//     > = {
//       amount: parsedAmount,
//       type: type,
//       accountId: parseInt(selectedAccountId),
//       description: description.trim() || null,
//       date: date,
//       bsDate: bsDateString,
//       bsYear: bsYear,
//       bsMonth: bsMonth,
//       // Default nulls, overridden by logic below
//       toAccountId: null,
//       categoryId: null,
//       contactId: null,
//       goalId: null,
//     };

//     // Type-specific field assignments and validations
//     if (type === "INCOME" || type === "EXPENSE") {
//       if (!selectedCategoryId) {
//         Alert.alert("Error", `Transaction type '${type}' requires a category.`);
//         return;
//       }
//       transactionData.categoryId = parseInt(selectedCategoryId);
//     } else if (type === "TRANSFER") {
//       if (!selectedToAccountId || selectedAccountId === selectedToAccountId) {
//         Alert.alert(
//           "Error",
//           "For transfers, please select a different destination account.",
//         );
//         return;
//       }
//       transactionData.toAccountId = parseInt(selectedToAccountId);
//       if (selectedGoalId) {
//         // Transfers can optionally link to goals
//         transactionData.goalId = parseInt(selectedGoalId);
//       }
//     } else if (
//       type === "LENT" ||
//       type === "BORROWED" ||
//       type === "DEBT_REPAYMENT"
//     ) {
//       if (!selectedContactId) {
//         Alert.alert("Error", `Transaction type '${type}' requires a contact.`);
//         return;
//       }
//       transactionData.contactId = parseInt(selectedContactId);
//       // Debt-related transactions don't typically have categories or goals linked here
//     }

//     // Assign goalId if applicable and not already assigned (e.g., from Transfer)
//     if (type === "INCOME" && selectedGoalId) {
//       transactionData.goalId = parseInt(selectedGoalId);
//     }

//     try {
//       await addTransaction(db, user.id, transactionData);
//       Alert.alert("Success", "Transaction added successfully!");
//       setAddModalVisible(false);
//       resetForm();
//     } catch (error: any) {
//       console.error("Error adding transaction:", error);
//       Alert.alert(
//         "Error",
//         error.message || "Failed to add transaction. Please try again.",
//       );
//     }
//   };

//   // --- Get Transaction Icon ---
//   const getTransactionIcon = (type: TransactionWithDetails["type"]) => {
//     switch (type) {
//       case "INCOME":
//         return { name: "arrow-up-circle", color: "green" };
//       case "EXPENSE":
//         return { name: "arrow-down-circle", color: colors.notification };
//       case "TRANSFER":
//         return { name: "swap-horizontal", color: colors.primary };
//       case "LENT":
//         return { name: "person-add", color: colors.primary };
//       case "BORROWED":
//         return { name: "person-remove", color: colors.notification };
//       case "DEBT_REPAYMENT":
//         return { name: "wallet", color: colors.text };
//       default:
//         return { name: "help-circle", color: colors.text };
//     }
//   };

//   // --- Loading States for Main List ---
//   if (loadingTransactions) {
//     return (
//       <ThemedView style={styles.centeredContainer}>
//         <ThemedText>Loading transactions...</ThemedText>
//       </ThemedView>
//     );
//   }

//   if (errorTransactions) {
//     return (
//       <ThemedView style={styles.centeredContainer}>
//         <ThemedText>Error: {errorTransactions}</ThemedText>
//       </ThemedView>
//     );
//   }

//   const currentAmountFloat = parseFloat(amount) || 0;

//   return (
//     <ThemedView style={styles.container}>
//       <ThemedText type="title" style={styles.header}>
//         Transactions
//       </ThemedText>

//       {/* --- Transaction List --- */}
//       <FlatList
//         data={transactions}
//         keyExtractor={(item) => item.id.toString()}
//         renderItem={({ item }) => {
//           const icon = getTransactionIcon(item.type);
//           const itemDate = new Date(item.date);
//           const nepaliItemDate = toNepaliDate(itemDate);

//           return (
//             <Pressable
//               style={[
//                 styles.transactionItem,
//                 { borderColor: colors.border, backgroundColor: colors.card },
//               ]}
//               onPress={() =>
//                 Alert.alert(
//                   "Transaction Details",
//                   `Amount: ${item.amount}\nType: ${item.type}\nDesc: ${item.description || "N/A"}`,
//                 )
//               }>
//               <Ionicons
//                 name={icon.name as any}
//                 size={28}
//                 color={icon.color}
//                 style={styles.transactionIcon}
//               />
//               <View style={styles.transactionDetails}>
//                 <ThemedText type="subtitle">
//                   {item.description || item.type}
//                 </ThemedText>
//                 {item.category && (
//                   <ThemedText type="default">{item.category.name}</ThemedText>
//                 )}
//                 {item.type === "TRANSFER" ? (
//                   <ThemedText type="default">
//                     From: {item.account?.name || "N/A"} To:{" "}
//                     {item.toAccount?.name || "N/A"}
//                   </ThemedText>
//                 ) : (
//                   item.account && (
//                     <ThemedText type="default">
//                       Account: {item.account.name}
//                     </ThemedText>
//                   )
//                 )}
//                 {item.goal && (
//                   <ThemedText type="default">Goal: {item.goal.name}</ThemedText>
//                 )}
//                 {item.contact && (
//                   <ThemedText type="default">
//                     Contact: {item.contact.name}
//                   </ThemedText>
//                 )}{" "}
//                 {/* <--- NEW: Display linked contact */}
//                 <ThemedText type="default">
//                   {itemDate.toLocaleDateString()} (
//                   {formatBsDate(nepaliItemDate)})
//                 </ThemedText>
//               </View>
//               <ThemedText
//                 style={[
//                   styles.transactionAmount,
//                   {
//                     color:
//                       item.type === "INCOME" ? "green" : colors.notification,
//                   },
//                 ]}>
//                 {item.type === "INCOME" ? "+" : "-"} {item.amount.toFixed(2)}
//               </ThemedText>
//             </Pressable>
//           );
//         }}
//         ListEmptyComponent={() => (
//           <ThemedText style={styles.emptyText}>
//             No transactions found. Click "Add" to get started!
//           </ThemedText>
//         )}
//         style={styles.transactionList}
//         contentContainerStyle={styles.transactionListContent}
//       />

//       {/* --- Add Transaction Button (Fixed at Bottom) --- */}
//       <View style={styles.addButtonContainer}>
//         <Button
//           title="Add New Transaction"
//           onPress={() => {
//             setAddModalVisible(true);
//             resetForm();
//           }}
//         />
//       </View>

//       {/* --- Add Transaction Modal --- */}
//       <Modal
//         animationType="slide"
//         transparent={false}
//         visible={isAddModalVisible}
//         onRequestClose={() => setAddModalVisible(false)}>
//         <KeyboardAvoidingView
//           behavior={Platform.OS === "ios" ? "padding" : "height"}
//           style={styles.keyboardAvoidingContainer}
//           keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}>
//           <ScrollView
//             contentContainerStyle={[
//               styles.scrollViewContent,
//               { backgroundColor: colors.background },
//             ]}>
//             <ThemedView
//               style={{
//                 flexDirection: "row",
//                 justifyContent: "space-between",
//                 alignItems: "center",
//                 marginBottom: 20,
//               }}>
//               <ThemedText type="title" style={styles.modalHeader}>
//                 Add Transaction
//               </ThemedText>
//               <Button
//                 title="Cancel"
//                 onPress={() => setAddModalVisible(false)}
//                 color={colors.text}
//               />
//             </ThemedView>

//             {loadingFormDependencies ? (
//               <ThemedText style={styles.centeredText}>
//                 Loading accounts, categories, goals, and contacts...
//               </ThemedText>
//             ) : accounts.length === 0 || categories.length === 0 ? ( // Still check base dependencies
//               <View style={styles.centeredContainer}>
//                 <ThemedText>No accounts or categories found.</ThemedText>
//                 <ThemedText>
//                   Please add at least one account and category first.
//                 </ThemedText>
//                 <Button
//                   title="Go to Accounts"
//                   onPress={() => {
//                     setAddModalVisible(false);
//                     router.push("/(main_app)/(tabs)/accounts");
//                   }}
//                 />
//                 <Button
//                   title="Go to Categories"
//                   onPress={() => {
//                     setAddModalVisible(false);
//                     router.push("/(main_app)/categories");
//                   }}
//                 />
//               </View>
//             ) : (
//               <>
//                 {/* Amount */}
//                 <ThemedText style={styles.label}>Amount:</ThemedText>
//                 <TextInput
//                   placeholder="0.00"
//                   placeholderTextColor={colors.text}
//                   value={amount}
//                   onChangeText={setAmount}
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

//                 {/* Type */}
//                 <ThemedText style={styles.label}>Type:</ThemedText>
//                 <Picker
//                   selectedValue={type}
//                   onValueChange={(itemValue) =>
//                     setType(itemValue as typeof type)
//                   }
//                   style={[
//                     styles.picker,
//                     { color: colors.text, backgroundColor: colors.card },
//                   ]}>
//                   <Picker.Item label="Expense" value="EXPENSE" />
//                   <Picker.Item label="Income" value="INCOME" />
//                   <Picker.Item label="Transfer" value="TRANSFER" />
//                   <Picker.Item label="Lent" value="LENT" />
//                   <Picker.Item label="Borrowed" value="BORROWED" />
//                   <Picker.Item
//                     label="Repay Debt (You Pay)"
//                     value="DEBT_REPAYMENT"
//                   />
//                 </Picker>

//                 {/* Source Account */}
//                 <ThemedText style={styles.label}>
//                   {type === "TRANSFER" ? "From Account:" : "Account:"}
//                 </ThemedText>
//                 <Picker
//                   selectedValue={selectedAccountId}
//                   onValueChange={(itemValue) =>
//                     setSelectedAccountId(itemValue as string)
//                   }
//                   style={[
//                     styles.picker,
//                     { color: colors.text, backgroundColor: colors.card },
//                   ]}>
//                   {accounts.map((acc) => (
//                     <Picker.Item
//                       key={acc.id}
//                       label={`${acc.name} (NPR ${acc?.balance?.toFixed(2)})`}
//                       value={acc.id.toString()}
//                     />
//                   ))}
//                 </Picker>

//                 {/* Destination Account (Only for TRANSFER) */}
//                 {type === "TRANSFER" && (
//                   <>
//                     <ThemedText style={styles.label}>To Account:</ThemedText>
//                     <Picker
//                       selectedValue={selectedToAccountId}
//                       onValueChange={(itemValue) =>
//                         setSelectedToAccountId(itemValue as string)
//                       }
//                       style={[
//                         styles.picker,
//                         { color: colors.text, backgroundColor: colors.card },
//                       ]}>
//                       {accounts.map((acc) => (
//                         <Picker.Item
//                           key={acc.id}
//                           label={`${acc.name} (NPR ${acc?.balance?.toFixed(2)})`}
//                           value={acc.id.toString()}
//                         />
//                       ))}
//                     </Picker>
//                   </>
//                 )}

//                 {/* Category (Conditionally rendered for INCOME/EXPENSE) */}
//                 {(type === "INCOME" || type === "EXPENSE") && (
//                   <>
//                     <ThemedText style={styles.label}>Category:</ThemedText>
//                     <Picker
//                       selectedValue={selectedCategoryId}
//                       onValueChange={(itemValue) =>
//                         setSelectedCategoryId(itemValue as string)
//                       }
//                       style={[
//                         styles.picker,
//                         { color: colors.text, backgroundColor: colors.card },
//                       ]}>
//                       {categories
//                         .filter((cat) => cat.type === type)
//                         .map((cat) => (
//                           <Picker.Item
//                             key={cat.id}
//                             label={cat.name}
//                             value={cat.id.toString()}
//                           />
//                         ))}
//                     </Picker>
//                   </>
//                 )}

//                 {/* --- Budget Feedback (Only for Expense) --- */}
//                 {type === "EXPENSE" && selectedCategoryId && (
//                   <ThemedView style={styles.budgetFeedbackContainer}>
//                     {budgetFeedbackLoading ? (
//                       <ThemedText style={styles.budgetFeedbackText}>
//                         Loading budget info...
//                       </ThemedText>
//                     ) : currentBudget ? (
//                       <>
//                         <ThemedText style={styles.budgetFeedbackText}>
//                           Budget for {currentBudget.category.name} (
//                           {getNepaliMonthName(currentBudget.bsMonth)}{" "}
//                           {currentBudget.bsYear}):
//                         </ThemedText>
//                         <ThemedText
//                           type="defaultSemiBold"
//                           style={styles.budgetFeedbackAmount}>
//                           NPR {(currentSpent || 0).toFixed(2)} /{" "}
//                           {currentBudget.amount.toFixed(2)} Spent
//                         </ThemedText>
//                         {currentBudget.amount -
//                           (currentSpent + currentAmountFloat) <
//                           0 && (
//                             <ThemedText style={styles.budgetWarningText}>
//                               Adding this transaction will exceed your budget!
//                               (Remaining: NPR{" "}
//                               {(currentBudget.amount - currentSpent).toFixed(2)})
//                             </ThemedText>
//                           )}
//                         {currentBudget.amount -
//                           (currentSpent + currentAmountFloat) >=
//                           0 &&
//                           currentBudget.amount - currentSpent <
//                           0.1 * currentBudget.amount && (
//                             <ThemedText style={styles.budgetWarningText}>
//                               You're almost out of budget for this category!
//                               (Remaining: NPR{" "}
//                               {(currentBudget.amount - currentSpent).toFixed(2)}
//                               )
//                             </ThemedText>
//                           )}
//                       </>
//                     ) : (
//                       <ThemedText style={styles.budgetFeedbackText}>
//                         No budget set for this category and month.
//                       </ThemedText>
//                     )}
//                   </ThemedView>
//                 )}

//                 {/* --- Goal Selector (Conditional for INCOME/TRANSFER) --- */}
//                 {(type === "INCOME" || type === "TRANSFER") &&
//                   goals.length > 0 && (
//                     <>
//                       <ThemedText style={styles.label}>
//                         Link to Goal (Optional):
//                       </ThemedText>
//                       <Picker
//                         selectedValue={selectedGoalId}
//                         onValueChange={(itemValue) =>
//                           setSelectedGoalId(itemValue as string)
//                         }
//                         style={[
//                           styles.picker,
//                           { color: colors.text, backgroundColor: colors.card },
//                         ]}>
//                         <Picker.Item label="None" value={null} />
//                         {goals.map((goal) => (
//                           <Picker.Item
//                             key={goal.id}
//                             label={`${goal.name} (NPR ${(goal.currentAmount ?? 0).toFixed(2)} / ${goal.targetAmount.toFixed(2)})`}
//                             value={goal.id.toString()}
//                           />
//                         ))}
//                       </Picker>
//                       {selectedGoalId && (
//                         <ThemedText type="default" style={styles.goalHintText}>
//                           (This {type.toLowerCase()} will contribute NPR{" "}
//                           {currentAmountFloat.toFixed(2)} to "
//                           {
//                             goals.find(
//                               (g) => g.id.toString() === selectedGoalId,
//                             )?.name
//                           }
//                           ")
//                         </ThemedText>
//                       )}
//                     </>
//                   )}

//                 {/* --- NEW: Contact Selector (Conditional for LENT, BORROWED, DEBT_REPAYMENT) --- */}
//                 {(type === "LENT" ||
//                   type === "BORROWED" ||
//                   type === "DEBT_REPAYMENT") &&
//                   contacts.length > 0 && (
//                     <>
//                       <ThemedText style={styles.label}>
//                         Select Contact:
//                       </ThemedText>
//                       <Picker
//                         selectedValue={selectedContactId}
//                         onValueChange={(itemValue) =>
//                           setSelectedContactId(itemValue as string)
//                         }
//                         style={[
//                           styles.picker,
//                           { color: colors.text, backgroundColor: colors.card },
//                         ]}>
//                         <Picker.Item label="Select a Contact" value={null} />
//                         {contacts.map((contact) => (
//                           <Picker.Item
//                             key={contact.id}
//                             label={`${contact.name} (Outstanding: NPR ${(contact.outstandingBalance ?? 0).toFixed(2)})`}
//                             value={contact.id.toString()}
//                           />
//                         ))}
//                       </Picker>
//                       {selectedContactId && (
//                         <ThemedText type="default" style={styles.goalHintText}>
//                           {type === "LENT" &&
//                             `(You are lending NPR ${currentAmountFloat.toFixed(2)} to "${contacts.find((c) => c.id.toString() === selectedContactId)?.name}")`}
//                           {type === "BORROWED" &&
//                             `(You are borrowing NPR ${currentAmountFloat.toFixed(2)} from "${contacts.find((c) => c.id.toString() === selectedContactId)?.name}")`}
//                           {type === "DEBT_REPAYMENT" &&
//                             `(You are repaying NPR ${currentAmountFloat.toFixed(2)} to "${contacts.find((c) => c.id.toString() === selectedContactId)?.name}")`}
//                         </ThemedText>
//                       )}
//                       {contacts.length === 0 && (
//                         <ThemedText style={styles.emptyText}>
//                           No contacts found. Please add a contact to manage
//                           debt.
//                         </ThemedText>
//                       )}
//                     </>
//                   )}

//                 {/* Description */}
//                 <ThemedText style={styles.label}>
//                   Description (Optional):
//                 </ThemedText>
//                 <TextInput
//                   placeholder="e.g., Dinner with friends"
//                   placeholderTextColor={colors.text}
//                   value={description}
//                   onChangeText={setDescription}
//                   style={[
//                     styles.input,
//                     {
//                       borderColor: colors.border,
//                       backgroundColor: colors.card,
//                       color: colors.text,
//                     },
//                   ]}
//                   multiline
//                 />

//                 {/* Date Picker */}
//                 <ThemedText style={styles.label}>Date:</ThemedText>
//                 <TouchableOpacity
//                   onPress={() => setShowDatePicker(true)}
//                   style={[
//                     styles.datePickerButton,
//                     { borderColor: colors.border, backgroundColor: colors.card },
//                   ]}>
//                   <ThemedText style={{ color: colors.text }}>
//                     {date.toLocaleDateString()} (
//                     {formatBsDate(toNepaliDate(date))})
//                   </ThemedText>
//                 </TouchableOpacity>
//                 {showDatePicker && (
//                   <DateTimePicker
//                     value={date}
//                     mode="date"
//                     display="default"
//                     onChange={onDateChange}
//                   />
//                 )}

//                 <View style={styles.modalButtonContainer}>
//                   <Button
//                     title="Add Transaction"
//                     onPress={handleAddTransaction}
//                   />
//                 </View>
//               </>
//             )}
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
//   centeredText: {
//     textAlign: "center",
//   },
//   header: {
//     textAlign: "center",
//     marginVertical: 10,
//   },
//   transactionList: {
//     flex: 1,
//   },
//   transactionListContent: {
//     paddingBottom: 20,
//   },
//   transactionItem: {
//     flexDirection: "row",
//     alignItems: "center",
//     padding: 15,
//     marginVertical: 8,
//     borderWidth: 1,
//     borderRadius: 8,
//   },
//   transactionIcon: {
//     marginRight: 15,
//   },
//   transactionDetails: {
//     flex: 1,
//   },
//   transactionAmount: {
//     fontWeight: "bold",
//     fontSize: 16,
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
//     height: 50,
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
//   budgetFeedbackContainer: {
//     marginTop: 20,
//     padding: 12,
//     borderWidth: 1,
//     borderRadius: 8,
//   },
//   budgetFeedbackText: {
//     fontSize: 14,
//   },
//   budgetFeedbackAmount: {
//     fontSize: 16,
//   },
//   budgetWarningText: {
//     fontSize: 14,
//     color: "orange",
//     fontWeight: "bold",
//     marginTop: 5,
//   },
//   goalHintText: {
//     marginTop: -5,
//     marginBottom: 10,
//     marginLeft: 5,
//     fontStyle: "italic",
//   },
// });



// app/(main_app)/(tabs)/transactions.tsx

import { ThemedText } from "@/components/themed-text";
import { useAuth } from "@/src/context/auth";
import {
  addTransaction,
  BudgetWithCategory,
  getAccountsForUser,
  getBudgetsForUser,
  getCategoriesForUser,
  getContactsForUser,
  getGoalsForUser,
  getSpentAmountForCategoryAndPeriod,
  getTransactionsForUser,
  GoalWithAccount,
  TransactionWithDetails,
} from "@/src/db/TransationOperations";
import { useDrizzle } from "@/src/db/client";
import * as schema from "@/src/db/schema";
import { Account, Category, Contact } from "@/src/db/schema";
import {
  formatBsDate,
  getNepaliMonthName,
  toNepaliDate,
} from "@/utils/dateUtils";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Picker } from "@react-native-picker/picker";
import { useTheme } from "@react-navigation/native";
import { router } from "expo-router";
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
  TextInput,
  TouchableOpacity,
  View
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
  blue: "#2563EB",
  amber: "#D97706",
  textPrimary: "#0A0A0A",
  textSecondary: "#6B6B6B",
  textMuted: "#9B9B9B",
};

const TYPE_CONFIG: Record<string, { color: string; icon: keyof typeof Ionicons.glyphMap; label: string }> = {
  INCOME: { color: C.green, icon: "arrow-down-circle", label: "Income" },
  EXPENSE: { color: C.red, icon: "arrow-up-circle", label: "Expense" },
  TRANSFER: { color: C.blue, icon: "swap-horizontal", label: "Transfer" },
  LENT: { color: C.amber, icon: "person-add-outline", label: "Lent" },
  BORROWED: { color: C.gray1, icon: "person-outline", label: "Borrowed" },
  DEBT_REPAYMENT: { color: C.gray2, icon: "wallet-outline", label: "Repayment" },
};

export default function TransactionsScreen() {
  const db = useDrizzle();
  const { user } = useAuth();
  const { colors } = useTheme();

  const [transactions, setTransactions] = useState<TransactionWithDetails[]>([]);
  const [loadingTransactions, setLoadingTransactions] = useState(true);
  const [errorTransactions, setErrorTransactions] = useState<string | null>(null);
  const [isAddModalVisible, setAddModalVisible] = useState(false);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"INCOME" | "EXPENSE" | "TRANSFER" | "LENT" | "BORROWED" | "DEBT_REPAYMENT">("EXPENSE");
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [selectedToAccountId, setSelectedToAccountId] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [goals, setGoals] = useState<GoalWithAccount[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loadingFormDependencies, setLoadingFormDependencies] = useState(true);
  const [currentBudget, setCurrentBudget] = useState<BudgetWithCategory | null>(null);
  const [currentSpent, setCurrentSpent] = useState<number>(0);
  const [budgetFeedbackLoading, setBudgetFeedbackLoading] = useState(false);

  const fetchTransactions = useCallback(async () => {
    if (!user?.id) { setLoadingTransactions(false); return; }
    try {
      setLoadingTransactions(true);
      const fetchedTransactions = await getTransactionsForUser(db, user.id);
      setTransactions(fetchedTransactions);
      setErrorTransactions(null);
    } catch (err) {
      setErrorTransactions("Failed to load transactions.");
    } finally {
      setLoadingTransactions(false);
    }
  }, [db, user]);

  useEffect(() => { fetchTransactions(); }, [fetchTransactions, isAddModalVisible]);

  const loadFormDependencies = useCallback(async () => {
    if (!user?.id) { setLoadingFormDependencies(false); return; }
    try {
      setLoadingFormDependencies(true);
      const [fetchedAccounts, fetchedCategories, fetchedGoals, fetchedContacts] = await Promise.all([
        getAccountsForUser(db, user.id),
        getCategoriesForUser(db, user.id),
        getGoalsForUser(db, user.id),
        getContactsForUser(db, user.id),
      ]);
      setAccounts(fetchedAccounts);
      setCategories(fetchedCategories);
      setGoals(fetchedGoals);
      setContacts(fetchedContacts);
      if (fetchedAccounts.length > 0) {
        if (!selectedAccountId) setSelectedAccountId(fetchedAccounts[0].id.toString());
        if (!selectedToAccountId) setSelectedToAccountId(fetchedAccounts[0].id.toString());
      } else {
        setSelectedAccountId(null);
        setSelectedToAccountId(null);
      }
      if (fetchedCategories.length > 0 && !selectedCategoryId) {
        const defaultExpenseCategory = fetchedCategories.find((cat) => cat.type === "EXPENSE");
        setSelectedCategoryId(defaultExpenseCategory ? defaultExpenseCategory.id.toString() : fetchedCategories[0].id.toString());
      } else if (fetchedCategories.length === 0) {
        setSelectedCategoryId(null);
      }
    } catch (err) {
      Alert.alert("Error", "Failed to load accounts, categories, goals, or contacts for the form.");
    } finally {
      setLoadingFormDependencies(false);
    }
  }, [db, user, selectedAccountId, selectedCategoryId, selectedToAccountId]);

  useEffect(() => {
    if (isAddModalVisible && (accounts.length === 0 || categories.length === 0 || goals.length === 0 || contacts.length === 0)) {
      loadFormDependencies();
    }
  }, [isAddModalVisible, accounts.length, categories.length, goals.length, contacts.length, loadFormDependencies]);

  const onDateChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || date;
    setShowDatePicker(Platform.OS === "ios");
    setDate(currentDate);
  };

  const resetForm = useCallback(() => {
    setAmount(""); setDescription(""); setType("EXPENSE"); setDate(new Date());
    if (accounts.length > 0) {
      setSelectedAccountId(accounts[0].id.toString());
      setSelectedToAccountId(accounts[0].id.toString());
    } else {
      setSelectedAccountId(null); setSelectedToAccountId(null);
    }
    if (categories.length > 0) {
      const defaultExpenseCategory = categories.find((cat) => cat.type === "EXPENSE");
      setSelectedCategoryId(defaultExpenseCategory ? defaultExpenseCategory.id.toString() : categories[0].id.toString());
    } else { setSelectedCategoryId(null); }
    setSelectedGoalId(null);
    setSelectedContactId(null);
  }, [accounts, categories]);

  useEffect(() => {
    async function fetchBudgetFeedback() {
      if (!user?.id || !selectedCategoryId || type !== "EXPENSE") { setCurrentBudget(null); setCurrentSpent(0); return; }
      setBudgetFeedbackLoading(true);
      try {
        const nepaliCurrentDate = toNepaliDate(new Date(date));
        const bsYear = nepaliCurrentDate.getYear();
        const bsMonth = nepaliCurrentDate.getMonth() + 1;
        const budgetsForMonth = await getBudgetsForUser(db, user.id, bsYear, bsMonth);
        const relevantBudget = budgetsForMonth.find((b) => b.categoryId === parseInt(selectedCategoryId!));
        if (relevantBudget) {
          setCurrentBudget(relevantBudget);
          const spent = await getSpentAmountForCategoryAndPeriod(db, user.id, parseInt(selectedCategoryId!), bsYear, bsMonth);
          setCurrentSpent(spent);
        } else { setCurrentBudget(null); setCurrentSpent(0); }
      } catch (err) { setCurrentBudget(null); setCurrentSpent(0); }
      finally { setBudgetFeedbackLoading(false); }
    }
    if (isAddModalVisible) { fetchBudgetFeedback(); }
  }, [user, db, selectedCategoryId, date, type, isAddModalVisible]);

  const handleAddTransaction = async () => {
    if (!user?.id || !selectedAccountId || !amount.trim()) {
      Alert.alert("Error", "Please fill all required fields (Account, Amount)."); return;
    }
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) { Alert.alert("Error", "Please enter a valid amount."); return; }
    const nepaliDate = toNepaliDate(date);
    const bsDateString = formatBsDate(nepaliDate);
    const bsYear = nepaliDate.getYear();
    const bsMonth = nepaliDate.getMonth() + 1;
    const transactionData: Omit<schema.Transaction, "id" | "userId" | "createdAt" | "updatedAt" | "deletedAt" | "isSplit" | "tags" | "attachmentUrl"> = {
      amount: parsedAmount, type, accountId: parseInt(selectedAccountId),
      description: description.trim() || null, date, bsDate: bsDateString, bsYear, bsMonth,
      toAccountId: null, categoryId: null, contactId: null, goalId: null,
    };
    if (type === "INCOME" || type === "EXPENSE") {
      if (!selectedCategoryId) { Alert.alert("Error", `Transaction type '${type}' requires a category.`); return; }
      transactionData.categoryId = parseInt(selectedCategoryId);
    } else if (type === "TRANSFER") {
      if (!selectedToAccountId || selectedAccountId === selectedToAccountId) {
        Alert.alert("Error", "For transfers, please select a different destination account."); return;
      }
      transactionData.toAccountId = parseInt(selectedToAccountId);
      if (selectedGoalId) transactionData.goalId = parseInt(selectedGoalId);
    } else if (type === "LENT" || type === "BORROWED" || type === "DEBT_REPAYMENT") {
      if (!selectedContactId) { Alert.alert("Error", `Transaction type '${type}' requires a contact.`); return; }
      transactionData.contactId = parseInt(selectedContactId);
    }
    if (type === "INCOME" && selectedGoalId) transactionData.goalId = parseInt(selectedGoalId);
    try {
      await addTransaction(db, user.id, transactionData);
      Alert.alert("Success", "Transaction added successfully!");
      setAddModalVisible(false); resetForm();
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to add transaction. Please try again.");
    }
  };

  const currentAmountFloat = parseFloat(amount) || 0;

  if (loadingTransactions) {
    return (
      <View style={styles.centeredContainer}>
        <Ionicons name="time-outline" size={32} color={C.gray4} />
        <ThemedText style={styles.centeredText}>Loading transactions…</ThemedText>
      </View>
    );
  }

  if (errorTransactions) {
    return (
      <View style={styles.centeredContainer}>
        <Ionicons name="alert-circle-outline" size={32} color={C.red} />
        <ThemedText style={styles.centeredText}>{errorTransactions}</ThemedText>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* ── HEADER ── */}
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>Transactions</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => { setAddModalVisible(true); resetForm(); }}
        >
          <Ionicons name="add" size={20} color={C.bg} />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      {/* ── LIST ── */}
      <FlatList
        data={transactions}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => {
          const cfg = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.EXPENSE;
          const itemDate = new Date(item.date);
          const nepaliItemDate = toNepaliDate(itemDate);
          const isIncome = item.type === "INCOME";
          return (
            <Pressable
              style={styles.txnCard}
              onPress={() => Alert.alert("Transaction Details", `Amount: ${item.amount}\nType: ${item.type}\nDesc: ${item.description || "N/A"}`)}
            >
              <View style={[styles.txnIconBox, { backgroundColor: cfg.color + "14" }]}>
                <Ionicons name={cfg.icon} size={22} color={cfg.color} />
              </View>
              <View style={styles.txnInfo}>
                <Text style={styles.txnTitle} numberOfLines={1}>
                  {item.description || cfg.label}
                </Text>
                <Text style={styles.txnMeta}>
                  {item.category?.name ?? (item.type === "TRANSFER" ? `${item.account?.name} → ${item.toAccount?.name}` : item.account?.name ?? "")}
                </Text>
                <Text style={styles.txnDate}>
                  {itemDate.toLocaleDateString()} · {formatBsDate(nepaliItemDate)}
                </Text>
              </View>
              <Text style={[styles.txnAmount, { color: isIncome ? C.green : C.red }]}>
                {isIncome ? "+" : "−"} Rs.{item.amount.toFixed(0)}
              </Text>
            </Pressable>
          );
        }}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={40} color={C.gray4} />
            <Text style={styles.emptyTitle}>No transactions yet</Text>
            <Text style={styles.emptySubtitle}>Tap Add to record your first transaction</Text>
          </View>
        )}
      />

      {/* ── MODAL ── */}
      <Modal animationType="slide" transparent={false} visible={isAddModalVisible} onRequestClose={() => setAddModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
          <ScrollView style={styles.modalRoot} contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>

            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Transaction</Text>
              <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setAddModalVisible(false)}>
                <Ionicons name="close" size={20} color={C.gray1} />
              </TouchableOpacity>
            </View>

            {loadingFormDependencies ? (
              <View style={styles.centeredContainer}>
                <Text style={styles.centeredText}>Loading form…</Text>
              </View>
            ) : accounts.length === 0 || categories.length === 0 ? (
              <View style={styles.centeredContainer}>
                <Ionicons name="alert-circle-outline" size={32} color={C.amber} />
                <Text style={[styles.centeredText, { marginTop: 8 }]}>No accounts or categories found.</Text>
                <Text style={styles.centeredSubText}>Please add at least one account and category first.</Text>
                <TouchableOpacity style={[styles.outlineBtn, { marginTop: 16 }]} onPress={() => { setAddModalVisible(false); router.push("/(main_app)/(tabs)/accounts"); }}>
                  <Text style={styles.outlineBtnText}>Go to Accounts</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.outlineBtn, { marginTop: 8 }]} onPress={() => { setAddModalVisible(false); router.push("/(main_app)/categories"); }}>
                  <Text style={styles.outlineBtnText}>Go to Categories</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {/* Amount */}
                <Text style={styles.fieldLabel}>Amount</Text>
                <TextInput
                  placeholder="0.00" placeholderTextColor={C.gray4}
                  value={amount} onChangeText={setAmount} keyboardType="numeric"
                  style={styles.textInput}
                />

                {/* Type */}
                <Text style={styles.fieldLabel}>Type</Text>
                <View style={styles.pickerWrap}>
                  <Picker selectedValue={type} onValueChange={(v) => setType(v as typeof type)} style={styles.picker}>
                    <Picker.Item label="Expense" value="EXPENSE" />
                    <Picker.Item label="Income" value="INCOME" />
                    <Picker.Item label="Transfer" value="TRANSFER" />
                    <Picker.Item label="Lent" value="LENT" />
                    <Picker.Item label="Borrowed" value="BORROWED" />
                    <Picker.Item label="Repay Debt" value="DEBT_REPAYMENT" />
                  </Picker>
                </View>

                {/* Account */}
                <Text style={styles.fieldLabel}>{type === "TRANSFER" ? "From Account" : "Account"}</Text>
                <View style={styles.pickerWrap}>
                  <Picker selectedValue={selectedAccountId} onValueChange={(v) => setSelectedAccountId(v as string)} style={styles.picker}>
                    {accounts.map((acc) => (
                      <Picker.Item key={acc.id} label={`${acc.name} (Rs. ${acc?.balance?.toFixed(0)})`} value={acc.id.toString()} />
                    ))}
                  </Picker>
                </View>

                {/* To Account */}
                {type === "TRANSFER" && (
                  <>
                    <Text style={styles.fieldLabel}>To Account</Text>
                    <View style={styles.pickerWrap}>
                      <Picker selectedValue={selectedToAccountId} onValueChange={(v) => setSelectedToAccountId(v as string)} style={styles.picker}>
                        {accounts.map((acc) => (
                          <Picker.Item key={acc.id} label={`${acc.name} (Rs. ${acc?.balance?.toFixed(0)})`} value={acc.id.toString()} />
                        ))}
                      </Picker>
                    </View>
                  </>
                )}

                {/* Category */}
                {(type === "INCOME" || type === "EXPENSE") && (
                  <>
                    <Text style={styles.fieldLabel}>Category</Text>
                    <View style={styles.pickerWrap}>
                      <Picker selectedValue={selectedCategoryId} onValueChange={(v) => setSelectedCategoryId(v as string)} style={styles.picker}>
                        {categories.filter((cat) => cat.type === type).map((cat) => (
                          <Picker.Item key={cat.id} label={cat.name} value={cat.id.toString()} />
                        ))}
                      </Picker>
                    </View>
                  </>
                )}

                {/* Budget Feedback */}
                {type === "EXPENSE" && selectedCategoryId && (
                  <View style={styles.budgetBox}>
                    {budgetFeedbackLoading ? (
                      <Text style={styles.budgetText}>Loading budget info…</Text>
                    ) : currentBudget ? (
                      <>
                        <View style={styles.budgetRow}>
                          <Ionicons name="pie-chart-outline" size={14} color={C.gray2} />
                          <Text style={styles.budgetText}>
                            {currentBudget.category.name} — {getNepaliMonthName(currentBudget.bsMonth)} {currentBudget.bsYear}
                          </Text>
                        </View>
                        <Text style={styles.budgetAmount}>
                          Rs. {(currentSpent || 0).toFixed(0)} / {currentBudget.amount.toFixed(0)} spent
                        </Text>
                        {currentBudget.amount - (currentSpent + currentAmountFloat) < 0 && (
                          <View style={styles.budgetWarningRow}>
                            <Ionicons name="warning-outline" size={14} color={C.red} />
                            <Text style={styles.budgetWarning}>
                              Exceeds budget! Remaining: Rs. {(currentBudget.amount - currentSpent).toFixed(0)}
                            </Text>
                          </View>
                        )}
                        {currentBudget.amount - (currentSpent + currentAmountFloat) >= 0 &&
                          currentBudget.amount - currentSpent < 0.1 * currentBudget.amount && (
                            <View style={styles.budgetWarningRow}>
                              <Ionicons name="alert-circle-outline" size={14} color={C.amber} />
                              <Text style={[styles.budgetWarning, { color: C.amber }]}>
                                Almost out of budget! Remaining: Rs. {(currentBudget.amount - currentSpent).toFixed(0)}
                              </Text>
                            </View>
                          )}
                      </>
                    ) : (
                      <Text style={styles.budgetText}>No budget set for this category this month.</Text>
                    )}
                  </View>
                )}

                {/* Goal */}
                {(type === "INCOME" || type === "TRANSFER") && goals.length > 0 && (
                  <>
                    <Text style={styles.fieldLabel}>Link to Goal (Optional)</Text>
                    <View style={styles.pickerWrap}>
                      <Picker selectedValue={selectedGoalId} onValueChange={(v) => setSelectedGoalId(v as string)} style={styles.picker}>
                        <Picker.Item label="None" value={null} />
                        {goals.map((goal) => (
                          <Picker.Item key={goal.id} label={`${goal.name} (Rs. ${(goal.currentAmount ?? 0).toFixed(0)} / ${goal.targetAmount.toFixed(0)})`} value={goal.id.toString()} />
                        ))}
                      </Picker>
                    </View>
                    {selectedGoalId && (
                      <Text style={styles.hintText}>
                        Rs. {currentAmountFloat.toFixed(0)} → "{goals.find((g) => g.id.toString() === selectedGoalId)?.name}"
                      </Text>
                    )}
                  </>
                )}

                {/* Contact */}
                {(type === "LENT" || type === "BORROWED" || type === "DEBT_REPAYMENT") && contacts.length > 0 && (
                  <>
                    <Text style={styles.fieldLabel}>Select Contact</Text>
                    <View style={styles.pickerWrap}>
                      <Picker selectedValue={selectedContactId} onValueChange={(v) => setSelectedContactId(v as string)} style={styles.picker}>
                        <Picker.Item label="Select a Contact" value={null} />
                        {contacts.map((contact) => (
                          <Picker.Item key={contact.id} label={`${contact.name} (Balance: Rs. ${(contact.outstandingBalance ?? 0).toFixed(0)})`} value={contact.id.toString()} />
                        ))}
                      </Picker>
                    </View>
                    {selectedContactId && (
                      <Text style={styles.hintText}>
                        {type === "LENT" && `Lending Rs. ${currentAmountFloat.toFixed(0)} to "${contacts.find((c) => c.id.toString() === selectedContactId)?.name}"`}
                        {type === "BORROWED" && `Borrowing Rs. ${currentAmountFloat.toFixed(0)} from "${contacts.find((c) => c.id.toString() === selectedContactId)?.name}"`}
                        {type === "DEBT_REPAYMENT" && `Repaying Rs. ${currentAmountFloat.toFixed(0)} to "${contacts.find((c) => c.id.toString() === selectedContactId)?.name}"`}
                      </Text>
                    )}
                  </>
                )}

                {/* Description */}
                <Text style={styles.fieldLabel}>Description (Optional)</Text>
                <TextInput
                  placeholder="e.g., Dinner with friends" placeholderTextColor={C.gray4}
                  value={description} onChangeText={setDescription}
                  style={[styles.textInput, { minHeight: 72, textAlignVertical: "top" }]}
                  multiline
                />

                {/* Date */}
                <Text style={styles.fieldLabel}>Date</Text>
                <TouchableOpacity style={styles.dateBtn} onPress={() => setShowDatePicker(true)}>
                  <Ionicons name="calendar-outline" size={16} color={C.gray2} />
                  <Text style={styles.dateBtnText}>
                    {date.toLocaleDateString()} · {formatBsDate(toNepaliDate(date))}
                  </Text>
                </TouchableOpacity>
                {showDatePicker && (
                  <DateTimePicker value={date} mode="date" display="default" onChange={onDateChange} />
                )}

                {/* Submit */}
                <TouchableOpacity style={styles.submitBtn} onPress={handleAddTransaction}>
                  <Text style={styles.submitBtnText}>Add Transaction</Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

// ─── missing Text import ──────────────────────────────────────────────────────
import { Text } from "react-native";

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  centeredContainer: { flex: 1, justifyContent: "center", alignItems: "center", padding: 32, gap: 8 },
  centeredText: { fontSize: 15, color: C.textSecondary, textAlign: "center" },
  centeredSubText: { fontSize: 13, color: C.textMuted, textAlign: "center" },

  // Header
  pageHeader: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingTop: 60, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: C.border,
    backgroundColor: C.bg,
  },
  pageTitle: { fontSize: 24, fontWeight: "800", color: C.textPrimary, letterSpacing: -0.5 },
  addBtn: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: C.black, paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 10,
  },
  addBtnText: { fontSize: 14, fontWeight: "600", color: C.bg },

  // List
  listContent: { padding: 20, paddingBottom: 40 },
  separator: { height: 1, backgroundColor: C.border, marginLeft: 66 },

  txnCard: { flexDirection: "row", alignItems: "center", paddingVertical: 12, gap: 12 },
  txnIconBox: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  txnInfo: { flex: 1 },
  txnTitle: { fontSize: 14, fontWeight: "600", color: C.textPrimary, marginBottom: 2 },
  txnMeta: { fontSize: 12, color: C.textSecondary, marginBottom: 2 },
  txnDate: { fontSize: 11, color: C.textMuted },
  txnAmount: { fontSize: 14, fontWeight: "700", letterSpacing: -0.3 },

  // Empty
  emptyState: { alignItems: "center", paddingVertical: 60, gap: 10 },
  emptyTitle: { fontSize: 16, fontWeight: "600", color: C.gray2 },
  emptySubtitle: { fontSize: 13, color: C.textMuted },

  // Modal
  modalRoot: { flex: 1, backgroundColor: C.bg },
  modalScroll: { padding: 20, paddingTop: Platform.OS === "android" ? 20 : 56, paddingBottom: 60 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  modalTitle: { fontSize: 22, fontWeight: "800", color: C.textPrimary, letterSpacing: -0.5 },
  modalCloseBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.border,
    alignItems: "center", justifyContent: "center",
  },

  // Fields
  fieldLabel: { fontSize: 12, fontWeight: "600", color: C.textMuted, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 6, marginTop: 16 },
  textInput: {
    borderWidth: 1, borderColor: C.border, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: C.textPrimary, backgroundColor: C.surface,
  },
  pickerWrap: { borderWidth: 1, borderColor: C.border, borderRadius: 12, backgroundColor: C.surface, overflow: "hidden" },
  picker: { height: 50, color: C.textPrimary },
  dateBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderWidth: 1, borderColor: C.border, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 13, backgroundColor: C.surface,
  },
  dateBtnText: { fontSize: 14, color: C.textPrimary },
  hintText: { fontSize: 12, color: C.textMuted, marginTop: 6, fontStyle: "italic" },

  // Budget box
  budgetBox: {
    marginTop: 4, borderWidth: 1, borderColor: C.border, borderRadius: 12,
    padding: 12, backgroundColor: C.surface, gap: 4,
  },
  budgetRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  budgetText: { fontSize: 12, color: C.textSecondary },
  budgetAmount: { fontSize: 14, fontWeight: "600", color: C.textPrimary },
  budgetWarningRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  budgetWarning: { fontSize: 12, color: C.red, fontWeight: "500" },

  // Buttons
  submitBtn: {
    marginTop: 28, backgroundColor: C.black, borderRadius: 14,
    paddingVertical: 15, alignItems: "center",
  },
  submitBtnText: { fontSize: 15, fontWeight: "700", color: C.bg },
  outlineBtn: {
    borderWidth: 1, borderColor: C.borderDark, borderRadius: 10,
    paddingVertical: 11, paddingHorizontal: 20, alignItems: "center",
  },
  outlineBtnText: { fontSize: 14, color: C.textPrimary, fontWeight: "600" },
});
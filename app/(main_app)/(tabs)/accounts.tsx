// // src/screens/AccountsScreen.tsx (or App.tsx if it's your main component)
// import { Picker } from '@react-native-picker/picker';
// import React, { useCallback, useEffect, useState } from 'react';
// import {
//     ActivityIndicator,
//     Alert,
//     FlatList,
//     ScrollView,
//     StyleSheet,
//     Text,
//     View,
// } from 'react-native';
// import { Button, Icon, Input, ListItem, Switch } from 'react-native-elements';
// import Modal from 'react-native-modal';
// import { useDrizzle } from "../../../src/db/client";

// // Import Drizzle client and schema types
// import { useAuth } from '@/src/context/auth';
// import {
//     addAccount,
//     deleteAccount,
//     getAccountsForUser,
//     updateAccount
// } from '../../../src/db/crudOperations'; // Adjust path as needed
// import * as schema from '../../../src/db/schema'; // Adjust path as needed

// // Define the shape of an account for the form
// type AccountForm = Omit<
//   schema.Account,
//   'id' | 'userId' | 'createdAt' | 'updatedAt' | 'deletedAt'
// >;

// // Enum values for Pickers (derived from your schema)
// const accountTypes: Array<schema.Account['type']> = [
//   'CASH',
//   'BANK',
//   'WALLET',
//   'CREDIT_CARD',
// ];
// const providerTypes: string[] = [
//   'NONE',
//   'ESEWA',
//   'KHALTI',
//   'IME_PAY',
//   'FONEPAY',
//   'CONNECT_IPS',
// ];
// const AccountsScreen: React.FC = () => {
//     const db = useDrizzle()
//     const {user} = useAuth()
//   const [accounts, setAccounts] = useState<schema.Account[]>([]);
//   const [isLoading, setIsLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);

//   const [isModalVisible, setIsModalVisible] = useState(false);
//   const [editingAccount, setEditingAccount] = useState<schema.Account | null>(
//     null
//   ); // Null for new account, object for editing

//   // Form state
//   const [formValues, setFormValues] = useState<AccountForm>({
//     name: '',
//     type: 'BANK', // Default type
//     provider: 'NONE', // Default provider
//     balance: 0,
//     isIncludedInNetWorth: true,
//   });

//   // --- Fetch Accounts ---
//   const fetchAccounts = useCallback(async () => {
//     setIsLoading(true);
//     setError(null);
//     try {
//       const fetchedAccounts = await getAccountsForUser(db,user.id);
//       setAccounts(fetchedAccounts);
//     } catch (err: any) {
//       setError(err.message || 'Failed to fetch accounts.');
//       console.error('Fetch Accounts Error:', err);
//     } finally {
//       setIsLoading(false);
//     }
//   }, []);

//   useEffect(() => {
//     fetchAccounts();
//     // Optional: Reset DB on app start for dev/testing
//     // resetDatabase().then(() => fetchAccounts());
//   }, [fetchAccounts]);

//   // --- Modal & Form Handlers ---
//   const openAddModal = () => {
//     setEditingAccount(null); // Clear editing state for new account
//     setFormValues({
//       name: '',
//       type: 'BANK',
//       provider: 'NONE',
//       balance: 0,
//       isIncludedInNetWorth: true,
//     });
//     setIsModalVisible(true);
//   };

//   const openEditModal = (account: schema.Account) => {
//     setEditingAccount(account);
//     setFormValues({
//       name: account.name,
//       type: account.type,
//       provider: account.provider,
//       balance: account.balance,
//       isIncludedInNetWorth: account.isIncludedInNetWorth,
//     });
//     setIsModalVisible(true);
//   };

//   const closeModal = () => {
//     setIsModalVisible(false);
//     setError(null); // Clear any modal-specific errors
//   };

//   const handleFormChange = (key: keyof AccountForm, value: any) => {
//     setFormValues((prev) => ({ ...prev, [key]: value }));
//   };

//   // --- CRUD Operations ---
//   const handleSaveAccount = async () => {
//     if (!formValues.name.trim()) {
//       setError('Account name is required.');
//       return;
//     }

//     setIsLoading(true);
//     setError(null); // Clear previous errors

//     try {
//       const accountData = {
//         ...formValues,
//         balance: parseFloat((formValues.balance ?? 0).toString()), // Ensure balance is a number
//       };

//       if (editingAccount) {
//         // Update existing account
//         await updateAccount(db,editingAccount.id, accountData);
//       } else {
//         // Add new account
//         await addAccount(db,user.id,accountData);
//       }
//       closeModal();
//       await fetchAccounts(); // Refresh list
//     } catch (err: any) {
//       setError(
//         err.message ||
//           `Failed to ${editingAccount ? 'update' : 'add'} account.`
//       );
//       console.error('Save Account Error:', err);
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const handleDeleteAccount = (id: number) => {
//     Alert.alert(
//       'Delete Account',
//       'Are you sure you want to delete this account? This cannot be undone.',
//       [
//         {
//           text: 'Cancel',
//           style: 'cancel',
//         },
//         {
//           text: 'Delete',
//           style: 'destructive',
//           onPress: async () => {
//             setIsLoading(true);
//             setError(null);
//             try {
//               await deleteAccount(db,id);
//               await fetchAccounts(); // Refresh list
//             } catch (err: any) {
//               setError(err.message || 'Failed to delete account.');
//               console.error('Delete Account Error:', err);
//             } finally {
//               setIsLoading(false);
//             }
//           },
//         },
//       ],
//       { cancelable: true }
//     );
//   };

//   // --- Render Account Item ---
//   const renderAccountItem = ({ item }: { item: schema.Account }) => (
//     <ListItem bottomDivider>
//       <Icon name="account-balance-wallet" type="material" color="#6200EE" />
//       <ListItem.Content>
//         <ListItem.Title>{item.name}</ListItem.Title>
//         <ListItem.Subtitle>
//           Type: {item.type} | Balance: Rs. {item.balance?.toFixed(2)}
//         </ListItem.Subtitle>
//       </ListItem.Content>
//       <Button
//         icon={<Icon name="edit" type="material" color="white" size={18} />}
//         buttonStyle={styles.editButton}
//         onPress={() => openEditModal(item)}
//       />
//       <Button
//         icon={<Icon name="delete" type="material" color="white" size={18} />}
//         buttonStyle={styles.deleteButton}
//         onPress={() => handleDeleteAccount(item.id)}
//       />
//     </ListItem>
//   );

//   return (
//     <View style={styles.container}>
//       <Text style={styles.header}>My Accounts</Text>

//       {isLoading && <ActivityIndicator size="large" color="#0000ff" />}
//       {error && <Text style={styles.errorText}>{error}</Text>}

//       <Button
//         title="Add New Account"
//         onPress={openAddModal}
//         containerStyle={styles.addButtonContainer}
//         buttonStyle={styles.addButton}
//         icon={<Icon name="add" color="white" />}
//       />

//       {accounts.length === 0 && !isLoading && !error ? (
//         <Text style={styles.emptyText}>No accounts found. Add one!</Text>
//       ) : (
//         <FlatList
//           data={accounts}
//           keyExtractor={(item) => item.id.toString()}
//           renderItem={renderAccountItem}
//           contentContainerStyle={styles.listContent}
//         />
//       )}

//       {/* Add/Edit Account Modal */}
//       <Modal isVisible={isModalVisible} onBackdropPress={closeModal}>
//         <View style={styles.modalContent}>
//           <Text style={styles.modalHeader}>
//             {editingAccount ? 'Edit Account' : 'Add New Account'}
//           </Text>

//           {error && <Text style={styles.errorText}>{error}</Text>}

//           <ScrollView style={{ maxHeight: '80%' }}>
//             <Input
//               label="Account Name"
//               placeholder="e.g., My Bank Account"
//               value={formValues.name}
//               onChangeText={(text) => handleFormChange('name', text)}
//               containerStyle={styles.inputContainer}
//               errorMessage={!formValues.name.trim() ? 'Required' : undefined}
//             />

//             <Text style={styles.pickerLabel}>Account Type:</Text>
//             <View style={styles.pickerContainer}>
//               <Picker
//                 selectedValue={formValues.type}
//                 onValueChange={(itemValue) =>
//                   handleFormChange('type', itemValue)
//                 }
//                 style={styles.picker}
//               >
//                 {accountTypes.map((type) => (
//                   <Picker.Item key={type} label={type} value={type} />
//                 ))}
//               </Picker>
//             </View>

//             <Text style={styles.pickerLabel}>Provider (Optional):</Text>
//             <View style={styles.pickerContainer}>
//               <Picker
//                 selectedValue={formValues.provider}
//                 onValueChange={(itemValue) =>
//                   handleFormChange('provider', itemValue)
//                 }
//                 style={styles.picker}
//               >
//                 {providerTypes.map((provider) => (
//                   <Picker.Item
//                     key={provider}
//                     label={provider}
//                     value={provider}
//                   />
//                 ))}
//               </Picker>
//             </View>

//             <Input
//               label="Balance"
//               placeholder="0.00"
//               value={formValues.balance?.toString()}
//               onChangeText={(text) => handleFormChange('balance', text)}
//               keyboardType="numeric"
//               containerStyle={styles.inputContainer}
//             />

//             <View style={styles.switchContainer}>
//               <Text style={styles.switchLabel}>Include in Net Worth:</Text>
//               <Switch
//                 value={formValues.isIncludedInNetWorth}
//                 onValueChange={(value) =>
//                   handleFormChange('isIncludedInNetWorth', value)
//                 }
//               />
//             </View>
//           </ScrollView>

//           <View style={styles.modalButtonContainer}>
//             <Button
//               title="Cancel"
//               type="outline"
//               onPress={closeModal}
//               containerStyle={styles.modalButton}
//             />
//             <Button
//               title={editingAccount ? 'Update Account' : 'Add Account'}
//               onPress={handleSaveAccount}
//               containerStyle={styles.modalButton}
//               loading={isLoading}
//             />
//           </View>
//         </View>
//       </Modal>
//     </View>
//   );
// };

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     padding: 20,
//     backgroundColor: '#f5f5f5',
//     paddingTop: 50, // For iOS notch
//   },
//   header: {
//     fontSize: 28,
//     fontWeight: 'bold',
//     marginBottom: 20,
//     color: '#333',
//     textAlign: 'center',
//   },
//   addButtonContainer: {
//     marginBottom: 20,
//   },
//   addButton: {
//     backgroundColor: '#007bff',
//     borderRadius: 8,
//   },
//   listContent: {
//     paddingBottom: 20,
//   },
//   editButton: {
//     backgroundColor: '#28a745',
//     marginLeft: 10,
//     paddingHorizontal: 10,
//     borderRadius: 5,
//   },
//   deleteButton: {
//     backgroundColor: '#dc3545',
//     marginLeft: 10,
//     paddingHorizontal: 10,
//     borderRadius: 5,
//   },
//   emptyText: {
//     textAlign: 'center',
//     marginTop: 50,
//     fontSize: 18,
//     color: '#666',
//   },
//   errorText: {
//     color: 'red',
//     textAlign: 'center',
//     marginBottom: 10,
//     fontSize: 16,
//   },
//   modalContent: {
//     backgroundColor: 'white',
//     padding: 22,
//     borderRadius: 10,
//     borderColor: 'rgba(0, 0, 0, 0.1)',
//   },
//   modalHeader: {
//     fontSize: 22,
//     fontWeight: 'bold',
//     marginBottom: 20,
//     textAlign: 'center',
//     color: '#333',
//   },
//   inputContainer: {
//     marginBottom: 10,
//   },
//   pickerLabel: {
//     fontSize: 16,
//     color: '#86939e',
//     fontWeight: 'bold',
//     marginLeft: 10,
//     marginBottom: 5,
//   },
//   pickerContainer: {
//     borderColor: '#ccc',
//     borderWidth: 1,
//     borderRadius: 5,
//     marginBottom: 10,
//     overflow: 'hidden', // Ensures picker stays within bounds
//   },
//   picker: {
//     height: 50,
//     width: '100%',
//   },
//   switchContainer: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     paddingHorizontal: 10,
//     marginBottom: 20,
//     marginTop: 10,
//   },
//   switchLabel: {
//     fontSize: 16,
//     color: '#333',
//   },
//   modalButtonContainer: {
//     flexDirection: 'row',
//     justifyContent: 'space-around',
//     marginTop: 20,
//   },
//   modalButton: {
//     flex: 1,
//     marginHorizontal: 5,
//     borderRadius: 8,
//   },
// });

// export default AccountsScreen;



// app/(main_app)/(tabs)/accounts.tsx
import { useAuth } from '@/src/context/auth';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDrizzle } from "../../../src/db/client";
import {
  addAccount,
  deleteAccount,
  getAccountsForUser,
  updateAccount
} from '../../../src/db/crudOperations';
import * as schema from '../../../src/db/schema';

const C = {
  bg: "#FFFFFF", surface: "#F9F9F9", surfaceAlt: "#F2F2F2",
  border: "#E8E8E8", borderDark: "#D0D0D0",
  black: "#0A0A0A", gray1: "#3A3A3A", gray2: "#6B6B6B", gray3: "#9B9B9B", gray4: "#C8C8C8",
  green: "#16A34A", red: "#DC2626", blue: "#2563EB", amber: "#D97706",
  textPrimary: "#0A0A0A", textSecondary: "#6B6B6B", textMuted: "#9B9B9B",
};

type AccountForm = Omit<schema.Account, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'deletedAt'>;

const accountTypes: Array<schema.Account['type']> = ['CASH', 'BANK', 'WALLET', 'CREDIT_CARD'];
const providerTypes: string[] = ['NONE', 'ESEWA', 'KHALTI', 'IME_PAY', 'FONEPAY', 'CONNECT_IPS'];

const ACCOUNT_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  CASH: "cash-outline", BANK: "business-outline", WALLET: "wallet-outline", CREDIT_CARD: "card-outline",
};

const AccountsScreen: React.FC = () => {
  const db = useDrizzle();
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<schema.Account[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingAccount, setEditingAccount] = useState<schema.Account | null>(null);
  const [formValues, setFormValues] = useState<AccountForm>({
    name: '', type: 'BANK', provider: 'NONE', balance: 0, isIncludedInNetWorth: true,
  });

  const fetchAccounts = useCallback(async () => {
    setIsLoading(true); setError(null);
    try {
      setAccounts(await getAccountsForUser(db, user.id));
    } catch (err: any) {
      setError(err.message || 'Failed to fetch accounts.');
    } finally { setIsLoading(false); }
  }, []);

  useEffect(() => { fetchAccounts(); }, [fetchAccounts]);

  const openAddModal = () => {
    setEditingAccount(null);
    setFormValues({ name: '', type: 'BANK', provider: 'NONE', balance: 0, isIncludedInNetWorth: true });
    setIsModalVisible(true);
  };

  const openEditModal = (account: schema.Account) => {
    setEditingAccount(account);
    setFormValues({ name: account.name, type: account.type, provider: account.provider, balance: account.balance, isIncludedInNetWorth: account.isIncludedInNetWorth });
    setIsModalVisible(true);
  };

  const closeModal = () => { setIsModalVisible(false); setError(null); };
  const handleFormChange = (key: keyof AccountForm, value: any) => setFormValues((prev) => ({ ...prev, [key]: value }));

  const handleSaveAccount = async () => {
    if (!formValues.name.trim()) { setError('Account name is required.'); return; }
    setIsLoading(true); setError(null);
    try {
      const accountData = { ...formValues, balance: parseFloat((formValues.balance ?? 0).toString()) };
      if (editingAccount) await updateAccount(db, editingAccount.id, accountData);
      else await addAccount(db, user.id, accountData);
      closeModal(); await fetchAccounts();
    } catch (err: any) {
      setError(err.message || `Failed to ${editingAccount ? 'update' : 'add'} account.`);
    } finally { setIsLoading(false); }
  };

  const handleDeleteAccount = (id: number) => {
    Alert.alert('Delete Account', 'Are you sure? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          setIsLoading(true); setError(null);
          try { await deleteAccount(db, id); await fetchAccounts(); }
          catch (err: any) { setError(err.message || 'Failed to delete account.'); }
          finally { setIsLoading(false); }
        }
      },
    ], { cancelable: true });
  };

  // Total balance
  const totalBalance = accounts.reduce((s, a) => s + (a.isIncludedInNetWorth ? (a.balance ?? 0) : 0), 0);

  if (isLoading && accounts.length === 0) {
    return (
      <View style={S.centeredContainer}>
        <ActivityIndicator size="large" color={C.black} />
        <Text style={S.centeredText}>Loading accounts…</Text>
      </View>
    );
  }

  return (
    <View style={S.root}>
      {/* Header */}
      <View style={S.pageHeader}>
        <Text style={S.pageTitle}>Accounts</Text>
        <TouchableOpacity style={S.addBtn} onPress={openAddModal}>
          <Ionicons name="add" size={20} color={C.bg} />
          <Text style={S.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      {/* Summary card */}
      <View style={S.summaryCard}>
        <Text style={S.summaryLabel}>TOTAL BALANCE</Text>
        <Text style={S.summaryBalance}>Rs. {totalBalance.toLocaleString('en-NP', { maximumFractionDigits: 0 })}</Text>
        <Text style={S.summaryMeta}>{accounts.length} account{accounts.length !== 1 ? 's' : ''}</Text>
      </View>

      {error && (
        <View style={S.errorBox}>
          <Ionicons name="alert-circle-outline" size={16} color={C.red} />
          <Text style={S.errorText}>{error}</Text>
        </View>
      )}

      {/* List */}
      <FlatList
        data={accounts}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={S.listContent}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={S.separator} />}
        renderItem={({ item }) => {
          const icon = ACCOUNT_ICONS[item.type] ?? 'wallet-outline';
          return (
            <TouchableOpacity style={S.accountRow} onPress={() => openEditModal(item)}>
              <View style={S.accountIconWrap}>
                <Ionicons name={icon} size={20} color={C.gray1} />
              </View>
              <View style={S.accountInfo}>
                <Text style={S.accountName}>{item.name}</Text>
                <Text style={S.accountMeta}>
                  {item.type}{item.provider !== 'NONE' ? ` · ${item.provider}` : ''}
                  {!item.isIncludedInNetWorth ? ' · Excluded' : ''}
                </Text>
              </View>
              <View style={S.accountRight}>
                <Text style={S.accountBalance}>Rs. {(item.balance ?? 0).toLocaleString('en-NP', { maximumFractionDigits: 0 })}</Text>
                <TouchableOpacity style={S.deleteBtn} onPress={() => handleDeleteAccount(item.id)}>
                  <Ionicons name="trash-outline" size={14} color={C.red} />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={!isLoading ? (
          <View style={S.emptyState}>
            <Ionicons name="wallet-outline" size={40} color={C.gray4} />
            <Text style={S.emptyTitle}>No accounts yet</Text>
            <Text style={S.emptySubtitle}>Tap Add to create your first account</Text>
          </View>
        ) : null}
      />

      {/* Modal */}
      <Modal visible={isModalVisible} animationType="slide" transparent={false} onRequestClose={closeModal}>
        <ScrollView style={S.modalRoot} contentContainerStyle={S.modalScroll} showsVerticalScrollIndicator={false}>
          <View style={S.modalHeader}>
            <Text style={S.modalTitle}>{editingAccount ? 'Edit Account' : 'New Account'}</Text>
            <TouchableOpacity style={S.modalCloseBtn} onPress={closeModal}>
              <Ionicons name="close" size={20} color={C.gray1} />
            </TouchableOpacity>
          </View>

          {error && (
            <View style={S.errorBox}>
              <Ionicons name="alert-circle-outline" size={14} color={C.red} />
              <Text style={S.errorText}>{error}</Text>
            </View>
          )}

          <Text style={S.fieldLabel}>Account Name</Text>
          <TextInput
            placeholder="e.g., My Bank Account" placeholderTextColor={C.gray4}
            value={formValues.name} onChangeText={(t) => handleFormChange('name', t)}
            style={S.textInput}
          />

          <Text style={S.fieldLabel}>Account Type</Text>
          <View style={S.pickerWrap}>
            <Picker selectedValue={formValues.type} onValueChange={(v) => handleFormChange('type', v)} style={S.picker}>
              {accountTypes.map((t) => <Picker.Item key={t} label={t} value={t} />)}
            </Picker>
          </View>

          <Text style={S.fieldLabel}>Provider (Optional)</Text>
          <View style={S.pickerWrap}>
            <Picker selectedValue={formValues.provider} onValueChange={(v) => handleFormChange('provider', v)} style={S.picker}>
              {providerTypes.map((p) => <Picker.Item key={p} label={p} value={p} />)}
            </Picker>
          </View>

          <Text style={S.fieldLabel}>Balance</Text>
          <TextInput
            placeholder="0.00" placeholderTextColor={C.gray4}
            value={formValues.balance?.toString()} onChangeText={(t) => handleFormChange('balance', t)}
            keyboardType="numeric" style={S.textInput}
          />

          <View style={S.switchRow}>
            <View>
              <Text style={S.switchLabel}>Include in Net Worth</Text>
              <Text style={S.switchSub}>Count this account in your total balance</Text>
            </View>
            <Switch
              value={formValues.isIncludedInNetWorth ?? true}
              onValueChange={(v) => handleFormChange('isIncludedInNetWorth', v)}
              trackColor={{ false: C.border, true: C.black }}
              thumbColor={C.bg}
            />
          </View>

          <TouchableOpacity style={S.submitBtn} onPress={handleSaveAccount} disabled={isLoading}>
            {isLoading ? <ActivityIndicator color={C.bg} /> : (
              <Text style={S.submitBtnText}>{editingAccount ? 'Update Account' : 'Add Account'}</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={S.cancelBtn} onPress={closeModal}>
            <Text style={S.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
        </ScrollView>
      </Modal>
    </View>
  );
};

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  centeredContainer: { flex: 1, justifyContent: "center", alignItems: "center", gap: 10 },
  centeredText: { fontSize: 15, color: C.textSecondary },
  pageHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingTop: 60, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: C.border },
  pageTitle: { fontSize: 24, fontWeight: "800", color: C.textPrimary, letterSpacing: -0.5 },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: C.black, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { fontSize: 14, fontWeight: "600", color: C.bg },
  summaryCard: { margin: 20, marginBottom: 8, backgroundColor: C.black, borderRadius: 18, padding: 20 },
  summaryLabel: { fontSize: 10, fontWeight: "600", color: "#707070", letterSpacing: 1.5, marginBottom: 6 },
  summaryBalance: { fontSize: 30, fontWeight: "800", color: C.bg, letterSpacing: -1, marginBottom: 4 },
  summaryMeta: { fontSize: 12, color: "#707070" },
  errorBox: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 20, marginBottom: 8, padding: 12, borderRadius: 10, backgroundColor: C.red + "10", borderWidth: 1, borderColor: C.red + "30" },
  errorText: { fontSize: 13, color: C.red, flex: 1 },
  listContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40 },
  separator: { height: 1, backgroundColor: C.border, marginLeft: 62 },
  accountRow: { flexDirection: "row", alignItems: "center", paddingVertical: 14, gap: 12 },
  accountIconWrap: { width: 42, height: 42, borderRadius: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, alignItems: "center", justifyContent: "center" },
  accountInfo: { flex: 1 },
  accountName: { fontSize: 15, fontWeight: "600", color: C.textPrimary, marginBottom: 2 },
  accountMeta: { fontSize: 12, color: C.textMuted },
  accountRight: { alignItems: "flex-end", gap: 6 },
  accountBalance: { fontSize: 14, fontWeight: "800", color: C.textPrimary },
  deleteBtn: { width: 26, height: 26, borderRadius: 7, backgroundColor: C.red + "12", borderWidth: 1, borderColor: C.red + "30", alignItems: "center", justifyContent: "center" },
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
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 16, marginTop: 8 },
  switchLabel: { fontSize: 15, fontWeight: "600", color: C.textPrimary },
  switchSub: { fontSize: 12, color: C.textMuted, marginTop: 2 },
  submitBtn: { marginTop: 8, backgroundColor: C.black, borderRadius: 14, paddingVertical: 15, alignItems: "center" },
  submitBtnText: { fontSize: 15, fontWeight: "700", color: C.bg },
  cancelBtn: { marginTop: 10, borderRadius: 14, paddingVertical: 13, alignItems: "center", borderWidth: 1, borderColor: C.borderDark },
  cancelBtnText: { fontSize: 15, fontWeight: "600", color: C.gray1 },
});

export default AccountsScreen;
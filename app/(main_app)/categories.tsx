// // app/(main_app)/categories.tsx
// import { ThemedText } from '@/components/themed-text';
// import { ThemedView } from '@/components/themed-view';
// import { addCategory, getCategoriesForUser } from '@/src/db/CategoriesOperations';
// import { Ionicons } from '@expo/vector-icons'; // For icons in list/form
// import { Picker } from '@react-native-picker/picker'; // For category type selection
// import React, { useEffect, useState } from 'react';
// import { Alert, Button, FlatList, Pressable, StyleSheet, TextInput } from 'react-native';
// import { useAuth } from '../../src/context/auth';
// import { useDrizzle } from '../../src/db/client';
// import { Category } from '../../src/db/schema';

// export default function CategoriesScreen() {
//   const db = useDrizzle();
//   const { user } = useAuth();
//   const [categories, setCategories] = useState<Category[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);

//   // Form states
//   const [newCategoryName, setNewCategoryName] = useState('');
//   const [newCategoryType, setNewCategoryType] = useState<'INCOME' | 'EXPENSE'>('EXPENSE');
//   // Optional: For icon/color selection, but we'll keep it simple for now

//   const fetchCategories = async () => {
//     if (!user?.id) {
//       setLoading(false);
//       return;
//     }
//     try {
//       setLoading(true);
//       const fetchedCategories = await getCategoriesForUser(db, user.id);
//       setCategories(fetchedCategories);
//       setError(null);
//     } catch (err) {
//       console.error('Failed to fetch categories:', err);
//       setError('Failed to load categories.');
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     fetchCategories();
//   }, [db, user]); // Re-fetch if db or user changes

//   const handleAddCategory = async () => {
//     if (!user?.id) {
//       Alert.alert('Error', 'User not logged in.');
//       return;
//     }
//     if (!newCategoryName.trim()) {
//       Alert.alert('Error', 'Category name cannot be empty.');
//       return;
//     }

//     try {
//       const categoryData = {
//         name: newCategoryName.trim(),
//         type: newCategoryType,
//         parentId: null,
//         icon: null,
//         color: null,
//       };
//       await addCategory(db, user.id, categoryData);
//       Alert.alert('Success', 'Category added successfully!');
//       setNewCategoryName(''); // Clear form
//       await fetchCategories(); // Refresh list
//     } catch (err: any) {
//       console.error('Error adding category:', err);
//       if (err.message && err.message.includes('UNIQUE constraint failed')) {
//          Alert.alert('Error', 'A category with this name and type already exists.');
//       } else {
//         Alert.alert('Error', 'Failed to add category. Please try again.');
//       }
//     }
//   };

//   if (loading) {
//     return <ThemedView style={styles.centeredContainer}><ThemedText>Loading categories...</ThemedText></ThemedView>;
//   }

//   if (error) {
//     return <ThemedView style={styles.centeredContainer}><ThemedText>Error: {error}</ThemedText></ThemedView>;
//   }

//   return (
//     <ThemedView style={styles.container}>
//       <ThemedText type="title" style={styles.header}>Manage Categories</ThemedText>
//       {/* Add Category Form */}
//       <ThemedView style={styles.addCategoryForm}>
//         <ThemedText type="subtitle" style={styles.formHeader}>Add New Category</ThemedText>
//         <TextInput
//           placeholder="Category Name"
//           value={newCategoryName}
//           onChangeText={setNewCategoryName}
//           style={styles.input}
//         />
//         <Picker
//           selectedValue={newCategoryType}
//           onValueChange={(itemValue) => setNewCategoryType(itemValue as 'INCOME' | 'EXPENSE')}
//           style={styles.picker}
//           itemStyle={styles.pickerItem}
//         >
//           <Picker.Item label="Expense" value="EXPENSE" />
//           <Picker.Item label="Income" value="INCOME" />
//         </Picker>
//         <Button title="Add Category" onPress={handleAddCategory} />
//       </ThemedView>

//       {/* Category List */}
//       <FlatList
//         data={categories}
//         keyExtractor={(item) => item.id.toString()}
//         renderItem={({ item }) => (
//           <Pressable style={styles.categoryItem} onPress={() => Alert.alert('Category Details', `Name: ${item.name}\nType: ${item.type}`)}>
//             <Ionicons
//               name={item.type === 'INCOME' ? 'arrow-up-circle-outline' : 'arrow-down-circle-outline'}
//               size={24}
//               color={item.type === 'INCOME' ? 'green' : 'red'}
//               style={styles.categoryIcon}
//             />
//             <ThemedText type="subtitle" style={styles.categoryName}>{item.name}</ThemedText>
//             {/* <ThemedText>{item.type}</ThemedText> */}
//           </Pressable>
//         )}
//         ListEmptyComponent={() => (
//           <ThemedText style={styles.emptyText}>No categories found. Add one below!</ThemedText>
//         )}
//         style={styles.categoryList}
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
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   header: {
//     textAlign: 'center',
//     marginBottom: 20,
//   },
//   categoryList: {
//     flex: 1,
//     marginBottom: 20,
//   },
//   categoryItem: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     padding: 15,
//     marginVertical: 8,
//     borderWidth: 1,
//     borderRadius: 8,
//     // Adjust borderColor for theme if not already handled by ThemedView's defaults
//   },
//   categoryIcon: {
//     marginRight: 10,
//   },
//   categoryName: {
//     flex: 1, // Allow name to take available space
//   },
//   emptyText: {
//     textAlign: 'center',
//     marginTop: 20,
//     fontStyle: 'italic',
//   },
//   addCategoryForm: {
//     padding: 16,
//     borderTopWidth: 1,
//     // borderTopColor: '#eee', // Adjust for theme if not already handled by ThemedView's defaults
//     backgroundColor: '#f8f8f8', // Adjust for theme
//     borderRadius: 8,
//   },
//   formHeader: {
//     marginBottom: 10,
//     textAlign: 'center',
//   },
//   input: {
//     width: '100%',
//     marginVertical: 8,
//     padding: 10,
//     borderWidth: 1,
//     borderRadius: 5,
//     // borderColor: '#ccc', // Adjust for theme
//     backgroundColor: '#fff', // Adjust for theme
//   },
//   picker: {
//     width: '100%',
//     marginVertical: 8,
//     // backgroundColor: '#fff', // Adjust for theme if needed
//   },
//   pickerItem: {
//     // Platform-specific styling for picker items can be tricky.
//     // Ensure colors align with theme if custom styling is applied here.
//   }
// });


// app/(main_app)/categories.tsx
import { addCategory, getCategoriesForUser } from '@/src/db/CategoriesOperations';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../src/context/auth';
import { useDrizzle } from '../../src/db/client';
import { Category } from '../../src/db/schema';

const C = {
  bg: "#FFFFFF", surface: "#F9F9F9", surfaceAlt: "#F2F2F2",
  border: "#E8E8E8", borderDark: "#D0D0D0",
  black: "#0A0A0A", gray1: "#3A3A3A", gray2: "#6B6B6B", gray3: "#9B9B9B", gray4: "#C8C8C8",
  green: "#16A34A", red: "#DC2626",
  textPrimary: "#0A0A0A", textSecondary: "#6B6B6B", textMuted: "#9B9B9B",
};

export default function CategoriesScreen() {
  const db = useDrizzle();
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryType, setNewCategoryType] = useState<'INCOME' | 'EXPENSE'>('EXPENSE');
  const [showForm, setShowForm] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');

  const fetchCategories = async () => {
    if (!user?.id) { setLoading(false); return; }
    try {
      setLoading(true);
      setCategories(await getCategoriesForUser(db, user.id));
      setError(null);
    } catch { setError('Failed to load categories.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchCategories(); }, [db, user]);

  const handleAddCategory = async () => {
    if (!user?.id) { Alert.alert('Error', 'User not logged in.'); return; }
    if (!newCategoryName.trim()) { Alert.alert('Error', 'Category name cannot be empty.'); return; }
    try {
      await addCategory(db, user.id, { name: newCategoryName.trim(), type: newCategoryType, parentId: null, icon: null, color: null });
      Alert.alert('Success', 'Category added!');
      setNewCategoryName('');
      setShowForm(false);
      await fetchCategories();
    } catch (err: any) {
      if (err.message?.includes('UNIQUE constraint failed')) Alert.alert('Error', 'A category with this name and type already exists.');
      else Alert.alert('Error', 'Failed to add category.');
    }
  };

  const filtered = activeFilter === 'ALL' ? categories : categories.filter(c => c.type === activeFilter);

  if (loading) return (
    <View style={S.centeredContainer}>
      <Ionicons name="list-outline" size={32} color={C.gray4} />
      <Text style={S.centeredText}>Loading categories…</Text>
    </View>
  );

  return (
    <View style={S.root}>
      {/* Header */}
      <View style={S.pageHeader}>
        <Text style={S.pageTitle}>Categories</Text>
        <TouchableOpacity style={S.addBtn} onPress={() => setShowForm(!showForm)}>
          <Ionicons name={showForm ? "close" : "add"} size={20} color={C.bg} />
          <Text style={S.addBtnText}>{showForm ? "Cancel" : "New"}</Text>
        </TouchableOpacity>
      </View>

      {/* Add Form */}
      {showForm && (
        <View style={S.formCard}>
          <Text style={S.formTitle}>New Category</Text>
          <Text style={S.fieldLabel}>Name</Text>
          <TextInput
            placeholder="e.g., Food & Dining" placeholderTextColor={C.gray4}
            value={newCategoryName} onChangeText={setNewCategoryName}
            style={S.textInput}
          />
          <Text style={S.fieldLabel}>Type</Text>
          <View style={S.typeToggleRow}>
            {(['EXPENSE', 'INCOME'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                style={[S.typeBtn, newCategoryType === t && S.typeBtnActive]}
                onPress={() => setNewCategoryType(t)}
              >
                <Ionicons
                  name={t === 'INCOME' ? 'arrow-down-outline' : 'arrow-up-outline'}
                  size={14}
                  color={newCategoryType === t ? C.bg : C.gray2}
                />
                <Text style={[S.typeBtnText, newCategoryType === t && S.typeBtnTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity style={S.submitBtn} onPress={handleAddCategory}>
            <Text style={S.submitBtnText}>Add Category</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Filter tabs */}
      <View style={S.filterRow}>
        {(['ALL', 'EXPENSE', 'INCOME'] as const).map((f) => (
          <TouchableOpacity
            key={f}
            style={[S.filterTab, activeFilter === f && S.filterTabActive]}
            onPress={() => setActiveFilter(f)}
          >
            <Text style={[S.filterTabText, activeFilter === f && S.filterTabTextActive]}>
              {f === 'ALL' ? 'All' : f === 'EXPENSE' ? 'Expense' : 'Income'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={S.listContent}
        showsVerticalScrollIndicator={false}
        numColumns={2}
        columnWrapperStyle={S.columnWrapper}
        renderItem={({ item }) => {
          const isIncome = item.type === 'INCOME';
          return (
            <Pressable
              style={S.catCard}
              onPress={() => Alert.alert('Category', `Name: ${item.name}\nType: ${item.type}`)}
            >
              <View style={[S.catIcon, { backgroundColor: isIncome ? C.green + "14" : C.red + "14" }]}>
                <Ionicons
                  name={isIncome ? 'arrow-down-outline' : 'arrow-up-outline'}
                  size={18}
                  color={isIncome ? C.green : C.red}
                />
              </View>
              <Text style={S.catName} numberOfLines={2}>{item.name}</Text>
              <View style={[S.catTypePill, { backgroundColor: isIncome ? C.green + "14" : C.red + "14" }]}>
                <Text style={[S.catTypeText, { color: isIncome ? C.green : C.red }]}>
                  {isIncome ? 'Income' : 'Expense'}
                </Text>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={() => (
          <View style={S.emptyState}>
            <Ionicons name="list-outline" size={40} color={C.gray4} />
            <Text style={S.emptyTitle}>No categories found</Text>
            <Text style={S.emptySubtitle}>Tap New to add your first category</Text>
          </View>
        )}
      />
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  centeredContainer: { flex: 1, justifyContent: "center", alignItems: "center", gap: 10 },
  centeredText: { fontSize: 15, color: C.textSecondary },
  pageHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingTop: 60, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: C.border },
  pageTitle: { fontSize: 24, fontWeight: "800", color: C.textPrimary, letterSpacing: -0.5 },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: C.black, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { fontSize: 14, fontWeight: "600", color: C.bg },
  formCard: { margin: 20, backgroundColor: C.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.border },
  formTitle: { fontSize: 16, fontWeight: "700", color: C.textPrimary, marginBottom: 4 },
  fieldLabel: { fontSize: 12, fontWeight: "600", color: C.textMuted, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 6, marginTop: 12 },
  textInput: { borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: C.textPrimary, backgroundColor: C.bg },
  typeToggleRow: { flexDirection: "row", gap: 10 },
  typeBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg },
  typeBtnActive: { backgroundColor: C.black, borderColor: C.black },
  typeBtnText: { fontSize: 13, fontWeight: "600", color: C.gray2 },
  typeBtnTextActive: { color: C.bg },
  submitBtn: { marginTop: 14, backgroundColor: C.black, borderRadius: 12, paddingVertical: 13, alignItems: "center" },
  submitBtnText: { fontSize: 14, fontWeight: "700", color: C.bg },
  filterRow: { flexDirection: "row", paddingHorizontal: 20, paddingVertical: 12, gap: 8 },
  filterTab: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface },
  filterTabActive: { backgroundColor: C.black, borderColor: C.black },
  filterTabText: { fontSize: 13, fontWeight: "600", color: C.gray2 },
  filterTabTextActive: { color: C.bg },
  listContent: { padding: 20, paddingTop: 4, paddingBottom: 40 },
  columnWrapper: { gap: 12, marginBottom: 12 },
  catCard: { flex: 1, backgroundColor: C.surface, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.border, gap: 8 },
  catIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  catName: { fontSize: 13, fontWeight: "700", color: C.textPrimary, flex: 1 },
  catTypePill: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5 },
  catTypeText: { fontSize: 10, fontWeight: "600" },
  emptyState: { alignItems: "center", paddingVertical: 60, gap: 10 },
  emptyTitle: { fontSize: 16, fontWeight: "600", color: C.gray2 },
  emptySubtitle: { fontSize: 13, color: C.textMuted },
});
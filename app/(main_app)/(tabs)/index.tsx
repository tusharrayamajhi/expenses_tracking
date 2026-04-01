// app/(main_app)/(tabs)/index.tsx
import { useAuth } from "@/src/context/auth";
import { useDrizzle } from "@/src/db/client";
import {
  getHomeData,
  type BudgetOverview,
  type GoalProgress,
  type HomeData,
  type RecentTransaction,
} from "@/src/db/homeOperations";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// ─── THEME ───────────────────────────────────────────────────────────────────
const C = {
  bg: "#FFFFFF",
  surface: "#F9F9F9",
  surfaceAlt: "#F2F2F2",
  border: "#E8E8E8",
  borderDark: "#D0D0D0",

  black: "#0A0A0A",
  blackSoft: "#1A1A1A",
  gray1: "#3A3A3A",
  gray2: "#6B6B6B",
  gray3: "#9B9B9B",
  gray4: "#C8C8C8",

  // Accent colors — used sparingly on text/icons only
  green: "#16A34A",
  red: "#DC2626",
  blue: "#2563EB",
  amber: "#D97706",

  textPrimary: "#0A0A0A",
  textSecondary: "#6B6B6B",
  textMuted: "#9B9B9B",
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const fmt = (n: number) =>
  "Rs. " + Math.abs(n).toLocaleString("en-NP", { maximumFractionDigits: 0 });

const fmtShort = (n: number): string => {
  if (n >= 100000) return `Rs.${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `Rs.${(n / 1000).toFixed(1)}K`;
  return `Rs.${Math.round(n)}`;
};

const typeColor = (type: RecentTransaction["type"]): string => {
  if (type === "INCOME") return C.green;
  if (type === "EXPENSE") return C.red;
  if (type === "TRANSFER") return C.blue;
  return C.amber;
};

const typeSign = (type: RecentTransaction["type"]): string => {
  if (type === "INCOME") return "+";
  if (type === "EXPENSE") return "−";
  return "";
};

const relativeDate = (d: Date): string => {
  const diff = Math.floor(
    (Date.now() - new Date(d).getTime()) / 86400000
  );
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff < 7) return `${diff}d ago`;
  return new Date(d).toLocaleDateString("en-NP", { month: "short", day: "numeric" });
};

const BS_MONTHS = [
  "Baisakh", "Jestha", "Asar", "Shrawan", "Bhadra", "Ashwin",
  "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra",
];

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

const QUICK_ACTIONS = [
  { label: "Add", icon: "add-outline", route: "/modal" },
  { label: "Transfer", icon: "swap-horizontal-outline", route: "/(main_app)/(tabs)/transactions" },
  { label: "Budget", icon: "pie-chart-outline", route: "/(main_app)/(tabs)/budgets" },
  { label: "Goals", icon: "trophy-outline", route: "/(main_app)/(tabs)/goals" },
];

const ACCOUNT_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  CASH: "cash-outline",
  BANK: "business-outline",
  WALLET: "wallet-outline",
  CREDIT_CARD: "card-outline",
};

// ─── ANIMATED COUNTER ────────────────────────────────────────────────────────
function AnimatedCounter({ value }: { value: number }) {
  const anim = useRef(new Animated.Value(0)).current;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    Animated.timing(anim, { toValue: value, duration: 900, useNativeDriver: false }).start();
    anim.addListener(({ value: v }) => setDisplay(Math.round(v)));
    return () => anim.removeAllListeners();
  }, [value]);

  return (
    <Text style={styles.balanceAmount}>
      Rs. {display.toLocaleString("en-NP")}
    </Text>
  );
}

// ─── SECTION HEADER ──────────────────────────────────────────────────────────
function SectionHeader({ title, onSeeAll }: { title: string; onSeeAll?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {onSeeAll && (
        <TouchableOpacity onPress={onSeeAll}>
          <Text style={styles.seeAll}>See all</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── EMPTY STATE ─────────────────────────────────────────────────────────────
function EmptyState({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={24} color={C.gray4} />
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

// ─── ACCOUNT CARD ─────────────────────────────────────────────────────────────
function AccountCard({ account }: { account: import("@/src/db/schema").Account }) {
  const icon = ACCOUNT_ICONS[account.type] ?? "wallet-outline";
  return (
    <View style={styles.accountCard}>
      <View style={styles.accountIconWrap}>
        <Ionicons name={icon} size={18} color={C.blackSoft} />
      </View>
      <Text style={styles.accountName} numberOfLines={1}>{account.name}</Text>
      <Text style={styles.accountType}>{account.type}</Text>
      <Text style={styles.accountBalance}>{fmtShort(account.balance ?? 0)}</Text>
    </View>
  );
}

// ─── STAT CARD ────────────────────────────────────────────────────────────────
function StatCard({
  label, value, icon, color,
}: {
  label: string; value: string; icon: keyof typeof Ionicons.glyphMap; color: string;
}) {
  return (
    <View style={styles.statCard}>
      <Ionicons name={icon} size={16} color={color} />
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
    </View>
  );
}

// ─── BUDGET ROW ───────────────────────────────────────────────────────────────
function BudgetRow({ item }: { item: BudgetOverview }) {
  const barAnim = useRef(new Animated.Value(0)).current;
  const isOver = item.percentage >= 100;
  const barColor = isOver ? C.red : item.percentage > 75 ? C.amber : C.black;

  useEffect(() => {
    Animated.spring(barAnim, {
      toValue: item.percentage / 100,
      useNativeDriver: false,
      tension: 60,
      friction: 9,
    }).start();
  }, [item.percentage]);

  return (
    <View style={styles.budgetRow}>
      <View style={styles.budgetTop}>
        <Text style={styles.budgetCat} numberOfLines={1}>{item.categoryName}</Text>
        <Text style={[styles.budgetPct, { color: barColor }]}>{item.percentage}%</Text>
      </View>
      <View style={styles.budgetBarBg}>
        <Animated.View
          style={[
            styles.budgetBarFill,
            {
              backgroundColor: barColor,
              width: barAnim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
            },
          ]}
        />
      </View>
      <Text style={styles.budgetSub}>
        {fmtShort(item.spentAmount)} of {fmtShort(item.budgetAmount)}
      </Text>
    </View>
  );
}

// ─── GOAL ROW ─────────────────────────────────────────────────────────────────
function GoalRow({ goal }: { goal: GoalProgress }) {
  const barAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(barAnim, { toValue: goal.percentage / 100, duration: 800, useNativeDriver: false }).start();
  }, [goal.percentage]);

  const statusColor = goal.status === "COMPLETED" ? C.green : goal.status === "PAUSED" ? C.gray3 : C.black;

  return (
    <View style={styles.goalRow}>
      <View style={styles.goalTop}>
        <Text style={styles.goalName} numberOfLines={1}>{goal.name}</Text>
        <Text style={[styles.goalPct, { color: statusColor }]}>{goal.percentage}%</Text>
      </View>
      <View style={styles.goalBarBg}>
        <Animated.View
          style={[
            styles.goalBarFill,
            {
              backgroundColor: statusColor,
              width: barAnim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
            },
          ]}
        />
      </View>
      <View style={styles.goalFooter}>
        <Text style={styles.goalAmounts}>
          {fmtShort(goal.currentAmount)} / {fmtShort(goal.targetAmount)}
        </Text>
        <View style={[styles.goalBadge, { borderColor: statusColor }]}>
          <Text style={[styles.goalBadgeText, { color: statusColor }]}>
            {goal.status === "IN_PROGRESS" ? "Active" : goal.status}
          </Text>
        </View>
      </View>
    </View>
  );
}

// ─── TRANSACTION ROW ──────────────────────────────────────────────────────────
function TxnRow({ item }: { item: RecentTransaction }) {
  const color = typeColor(item.type);
  const sign = typeSign(item.type);

  return (
    <View style={styles.txnRow}>
      <View style={styles.txnIconWrap}>
        <Ionicons
          name={(item.categoryIcon as keyof typeof Ionicons.glyphMap) ?? "receipt-outline"}
          size={17}
          color={C.gray1}
        />
      </View>
      <View style={styles.txnMid}>
        <Text style={styles.txnDesc} numberOfLines={1}>
          {item.description ?? item.categoryName ?? item.type}
        </Text>
        <Text style={styles.txnSub}>
          {item.accountName} · {relativeDate(item.date)}
        </Text>
      </View>
      <Text style={[styles.txnAmount, { color }]}>
        {sign}{fmt(item.amount)}
      </Text>
    </View>
  );
}

// ─── HOME SCREEN ──────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const db = useDrizzle();
  const { user } = useAuth();
  const router = useRouter();

  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const fadeIn = useRef(new Animated.Value(0)).current;

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const result = await getHomeData(db, user.id);
      setData(result);
      Animated.timing(fadeIn, { toValue: 1, duration: 400, useNativeDriver: true }).start();
    } catch (e) {
      console.error("HomeScreen load error:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [db, user.id]);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={C.black} />
        <Text style={styles.loadingText}>Loading…</Text>
      </View>
    );
  }

  const d = data!;
  const monthName = BS_MONTHS[(d.bsMonth - 1) % 12];

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={C.black} />
        }
      >
        <Animated.View style={{ opacity: fadeIn }}>

          {/* ── HEADER ──────────────────────────────────────────────────── */}
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>
                {getGreeting()}, {user?.fullName?.split(" ")[0] ?? "there"}
              </Text>
              <Text style={styles.monthLabel}>{monthName} {d.bsYear}</Text>
            </View>
            <TouchableOpacity style={styles.notifBtn}>
              <Ionicons name="notifications-outline" size={20} color={C.gray1} />
            </TouchableOpacity>
          </View>

          {/* ── NET WORTH CARD ──────────────────────────────────────────── */}
          <View style={styles.networthCard}>
            <Text style={styles.networthLabel}>TOTAL NET WORTH</Text>
            <AnimatedCounter value={d.stats.totalBalance} />

            <View style={styles.networthDivider} />

            <View style={styles.networthRow}>
              <View style={styles.networthItem}>
                <Text style={styles.networthItemLabel}>Income</Text>
                <Text style={[styles.networthItemVal, { color: C.green }]}>
                  {fmtShort(d.stats.totalIncome)}
                </Text>
              </View>
              <View style={styles.networthVSep} />
              <View style={styles.networthItem}>
                <Text style={styles.networthItemLabel}>Expense</Text>
                <Text style={[styles.networthItemVal, { color: C.red }]}>
                  {fmtShort(d.stats.totalExpense)}
                </Text>
              </View>
              <View style={styles.networthVSep} />
              <View style={styles.networthItem}>
                <Text style={styles.networthItemLabel}>Saved</Text>
                <Text style={[styles.networthItemVal, { color: "#FFFFFF" }]}>
                  {d.stats.savingsRate}%
                </Text>
              </View>
            </View>
          </View>

          {/* ── QUICK ACTIONS ───────────────────────────────────────────── */}
          <View style={styles.quickActions}>
            {QUICK_ACTIONS.map((a) => (
              <TouchableOpacity
                key={a.label}
                style={styles.qaItem}
                onPress={() => router.push(a.route as any)}
              >
                <View style={styles.qaIcon}>
                  <Ionicons name={a.icon as any} size={20} color={C.blackSoft} />
                </View>
                <Text style={styles.qaLabel}>{a.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── ACCOUNTS ────────────────────────────────────────────────── */}
          <SectionHeader
            title="Accounts"
            onSeeAll={() => router.push("/(main_app)/(tabs)/accounts" as any)}
          />
          {d.accounts.length === 0 ? (
            <View style={styles.emptyWrap}>
              <EmptyState icon="wallet-outline" text="No accounts yet" />
            </View>
          ) : (
            <FlatList
              data={d.accounts}
              keyExtractor={(i) => i.id.toString()}
              renderItem={({ item }) => <AccountCard account={item} />}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.accountsList}
            />
          )}

          {/* ── STATS ───────────────────────────────────────────────────── */}
          <View style={styles.statsRow}>
            <StatCard
              label="Income"
              value={fmtShort(d.stats.totalIncome)}
              icon="arrow-down-outline"
              color={C.green}
            />
            <StatCard
              label="Expense"
              value={fmtShort(d.stats.totalExpense)}
              icon="arrow-up-outline"
              color={C.red}
            />
            <StatCard
              label="Savings"
              value={`${d.stats.savingsRate}%`}
              icon="shield-checkmark-outline"
              color={C.blue}
            />
          </View>

          {/* ── BUDGETS ─────────────────────────────────────────────────── */}
          <SectionHeader
            title="Budgets"
            onSeeAll={() => router.push("/(main_app)/(tabs)/budgets" as any)}
          />
          <View style={styles.card}>
            {d.budgetOverviews.length === 0 ? (
              <EmptyState icon="pie-chart-outline" text="No budgets this month" />
            ) : (
              d.budgetOverviews.slice(0, 4).map((b, i) => (
                <React.Fragment key={b.id}>
                  <BudgetRow item={b} />
                  {i < Math.min(d.budgetOverviews.length, 4) - 1 && (
                    <View style={styles.rowDivider} />
                  )}
                </React.Fragment>
              ))
            )}
          </View>

          {/* ── GOALS ───────────────────────────────────────────────────── */}
          {d.goals.length > 0 && (
            <>
              <SectionHeader
                title="Goals"
                onSeeAll={() => router.push("/(main_app)/(tabs)/goals" as any)}
              />
              <View style={styles.card}>
                {d.goals.map((g, i) => (
                  <React.Fragment key={g.id}>
                    <GoalRow goal={g} />
                    {i < d.goals.length - 1 && <View style={styles.rowDivider} />}
                  </React.Fragment>
                ))}
              </View>
            </>
          )}

          {/* ── TRANSACTIONS ────────────────────────────────────────────── */}
          <SectionHeader
            title="Recent"
            onSeeAll={() => router.push("/(main_app)/(tabs)/transactions" as any)}
          />
          <View style={styles.card}>
            {d.recentTransactions.length === 0 ? (
              <EmptyState icon="receipt-outline" text="No transactions yet" />
            ) : (
              d.recentTransactions.map((t, i) => (
                <React.Fragment key={t.id}>
                  <TxnRow item={t} />
                  {i < d.recentTransactions.length - 1 && (
                    <View style={styles.rowDivider} />
                  )}
                </React.Fragment>
              ))
            )}
          </View>

          <View style={{ height: 40 }} />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 16 },

  loadingScreen: {
    flex: 1,
    backgroundColor: C.bg,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: { fontSize: 14, color: C.textSecondary },

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  greeting: {
    fontSize: 22,
    fontWeight: "700",
    color: C.textPrimary,
    letterSpacing: -0.4,
  },
  monthLabel: {
    fontSize: 13,
    color: C.textMuted,
    marginTop: 3,
  },
  notifBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
  },

  // Net Worth — solid black card
  networthCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    backgroundColor: C.black,
    borderRadius: 20,
    padding: 22,
  },
  networthLabel: {
    fontSize: 10,
    color: "#707070",
    letterSpacing: 1.5,
    marginBottom: 8,
    fontWeight: "600",
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -1.5,
    marginBottom: 20,
  },
  networthDivider: {
    height: 1,
    backgroundColor: "#2A2A2A",
    marginBottom: 16,
  },
  networthRow: { flexDirection: "row", justifyContent: "space-around" },
  networthItem: { alignItems: "center", gap: 5, flex: 1 },
  networthItemLabel: {
    fontSize: 10,
    color: "#707070",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  networthItemVal: { fontSize: 15, fontWeight: "700" },
  networthVSep: {
    width: 1,
    backgroundColor: "#2A2A2A",
    alignSelf: "stretch",
  },

  // Quick actions
  quickActions: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  qaItem: { alignItems: "center", gap: 8 },
  qaIcon: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
  },
  qaLabel: { fontSize: 11, color: C.textSecondary, fontWeight: "500" },

  // Section header
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: C.textPrimary,
    letterSpacing: -0.2,
  },
  seeAll: { fontSize: 13, color: C.gray2, fontWeight: "500" },

  // Accounts
  accountsList: {
    paddingHorizontal: 20,
    gap: 12,
    paddingBottom: 24,
  },
  accountCard: {
    width: 140,
    borderRadius: 16,
    padding: 16,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    gap: 5,
  },
  accountIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: C.surfaceAlt,
    borderWidth: 1,
    borderColor: C.borderDark,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  accountName: { fontSize: 13, fontWeight: "600", color: C.textPrimary },
  accountType: {
    fontSize: 10,
    color: C.textMuted,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  accountBalance: {
    fontSize: 16,
    fontWeight: "800",
    color: C.textPrimary,
    marginTop: 4,
    letterSpacing: -0.4,
  },

  // Stats
  statsRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 28,
  },
  statCard: {
    flex: 1,
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    gap: 5,
  },
  statLabel: {
    fontSize: 10,
    color: C.textMuted,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    fontWeight: "500",
  },
  statValue: { fontSize: 14, fontWeight: "800", letterSpacing: -0.4 },

  // Card
  card: {
    marginHorizontal: 20,
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 24,
  },
  rowDivider: { height: 1, backgroundColor: C.border, marginVertical: 2 },

  // Budgets
  budgetRow: { paddingVertical: 10 },
  budgetTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 7,
  },
  budgetCat: { fontSize: 14, fontWeight: "600", color: C.textPrimary, flex: 1 },
  budgetPct: { fontSize: 13, fontWeight: "700" },
  budgetBarBg: {
    height: 4,
    backgroundColor: C.border,
    borderRadius: 2,
    overflow: "hidden",
    marginBottom: 5,
  },
  budgetBarFill: { height: "100%", borderRadius: 2 },
  budgetSub: { fontSize: 11, color: C.textMuted },

  // Goals
  goalRow: { paddingVertical: 10 },
  goalTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 7,
  },
  goalName: { fontSize: 14, fontWeight: "600", color: C.textPrimary, flex: 1 },
  goalPct: { fontSize: 13, fontWeight: "700" },
  goalBarBg: {
    height: 4,
    backgroundColor: C.border,
    borderRadius: 2,
    overflow: "hidden",
    marginBottom: 7,
  },
  goalBarFill: { height: "100%", borderRadius: 2 },
  goalFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  goalAmounts: { fontSize: 11, color: C.textMuted },
  goalBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
  },
  goalBadgeText: { fontSize: 10, fontWeight: "600", letterSpacing: 0.3 },

  // Transactions
  txnRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    gap: 12,
  },
  txnIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: C.surfaceAlt,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
  },
  txnMid: { flex: 1 },
  txnDesc: { fontSize: 14, fontWeight: "600", color: C.textPrimary, marginBottom: 2 },
  txnSub: { fontSize: 11, color: C.textMuted },
  txnAmount: { fontSize: 14, fontWeight: "700", letterSpacing: -0.3 },

  // Empty
  emptyWrap: { marginHorizontal: 20, marginBottom: 24 },
  empty: { alignItems: "center", paddingVertical: 20, gap: 8 },
  emptyText: { fontSize: 13, color: C.textMuted },
});
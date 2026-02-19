import { useTheme } from "@/context/ThemeContext";
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BarChart } from "react-native-gifted-charts";


const OverviewGraph = ({ rawData }: { rawData: any[] }) => {

  const chartData: any[] = [];
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const { isDark, theme, toggleTheme } = useTheme();
  const recentData = rawData.slice(-6);

  recentData.forEach(item => {
    const monthLabel = monthNames[parseInt(item.month) - 1];

    chartData.push({
      value: item.income,
      labelComponent: () => (
        <View style={styles.label}>
          <Text style={{ color: theme.text, fontSize: 10 }}>{monthLabel}</Text>
        </View>
      ),
      frontColor: theme.income,
      spacing: 2,
      labelTextStyle: { color: theme.subText, fontSize: 10 },
    });
    chartData.push({
      value: item.expense,
      frontColor: theme.expense,
    });
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.card }]}>

      <View style={styles.headerBox}>
        <Text style={[styles.headerText, { color: theme.text }]}>6-Month Overview</Text>

        <TouchableOpacity onPress={toggleTheme}>
          <Ionicons name={isDark ? "sunny" : "moon"} size={22} color={theme.text} />
        </TouchableOpacity>
      </View>
        
        {/* line chart */}
      {rawData.length > 0 ? (
        <BarChart
          key={JSON.stringify(rawData)}
          data={chartData}
          barWidth={15}
          initialSpacing={15}
          spacing={18}
          noOfSections={3}
          yAxisThickness={0}
          xAxisThickness={0}
          hideRules
          hideYAxisText
          isAnimated
          animationDuration={500}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Ionicons name="stats-chart-outline" size={40} color={theme.subText} style={{ opacity: 0.5 }} />
          <Text style={[styles.emptyText, { color: theme.subText }]}>No data available yet</Text>
          <Text style={{ color: theme.subText, fontSize: 12, opacity: 0.7 }}>Record your transactions to see the graph</Text>
        </View>
      )}
    </View>
  );
};

export default OverviewGraph;

const styles = StyleSheet.create({
  label: { width: 30, alignItems: 'center' },
  container: {
    margin: 15,
    padding: 15,
    borderRadius: 20,
    position: 'relative'
  },
  headerBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20
  },
  headerText: { fontSize: 16, fontWeight: 'bold' },
  emptyContainer: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 10,
  }
})
import { Alert, ScrollView, Text, View } from 'react-native';
import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { Header } from '@/components/shared/Header';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useStyleAnalysis } from '@/hooks';
import { wardrobeService } from '@/services';
import type { PurchaseImpact } from '@/types';

export function StyleAnalysisScreen() {
  const navigation = useNavigation();
  const { data, isLoading, isError, refetch } = useStyleAnalysis();
  const [purchase, setPurchase] = useState<PurchaseImpact | null>(null);
  const [checkingPurchase, setCheckingPurchase] = useState(false);

  const testPurchase = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
    });
    if (result.canceled || !result.assets[0]) return;
    setCheckingPurchase(true);
    setPurchase(null);
    try {
      setPurchase(await wardrobeService.analyzePurchase(result.assets[0]));
    } catch (error) {
      Alert.alert('Could not analyze item', error instanceof Error ? error.message : 'Please try another image.');
    } finally {
      setCheckingPurchase(false);
    }
  };

  if (isLoading) return <ScreenWrapper loading />;
  if (isError || !data) {
    return <ScreenWrapper error="Could not analyze your wardrobe." onRetry={refetch} />;
  }

  return (
    <ScreenWrapper>
      <Header title="Style Analyzer" subtitle="Your wardrobe gaps and strengths" showBack onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <Card className="mb-5 overflow-hidden">
          <View className="flex-row items-center mb-3">
            <View className="w-11 h-11 rounded-full bg-accent-muted items-center justify-center mr-3">
              <Ionicons name="bag-check-outline" size={23} color="#C8A96E" />
            </View>
            <View className="flex-1">
              <Text className="text-text-primary font-display text-xl">Should I buy it?</Text>
              <Text className="text-text-secondary font-body mt-1">
                Preview its wardrobe value before spending.
              </Text>
            </View>
          </View>
          <Button label="Test a potential purchase" onPress={testPurchase} loading={checkingPurchase} />
          <Text className="text-text-tertiary font-body text-xs mt-3">
            The selected photo is analyzed temporarily and is not added to your wardrobe.
          </Text>
        </Card>

        {purchase && (
          <Card className="mb-5 border-accent">
            <View className="flex-row justify-between items-start">
              <View className="flex-1 pr-4">
                <Text className="text-text-secondary font-mono text-xs uppercase">Purchase impact</Text>
                <Text className="text-text-primary font-display text-2xl mt-1">{purchase.headline}</Text>
                <Text className="text-text-secondary font-body capitalize mt-2">
                  {purchase.detectedItem.color} {purchase.detectedItem.productType}
                </Text>
              </View>
              <View className="w-20 h-20 rounded-full border-4 border-accent items-center justify-center">
                <Text className="text-accent font-display text-2xl">{purchase.purchaseScore}</Text>
                <Text className="text-text-tertiary font-mono text-xs">/100</Text>
              </View>
            </View>

            <View className="flex-row mt-5 gap-3">
              <View className="flex-1 bg-surface-raised rounded-md p-3">
                <Text className="text-text-tertiary font-mono text-xs uppercase">Verdict</Text>
                <Text className="text-accent font-body-semibold text-lg capitalize mt-1">{purchase.verdict}</Text>
              </View>
              <View className="flex-1 bg-surface-raised rounded-md p-3">
                <Text className="text-text-tertiary font-mono text-xs uppercase">Could unlock</Text>
                <Text className="text-text-primary font-body-semibold text-lg mt-1">
                  {purchase.newOutfits} outfits
                </Text>
              </View>
            </View>

            <Text className="text-text-primary font-body-semibold mt-5 mb-2">Why this score</Text>
            {purchase.reasons.map((reason) => (
              <View key={reason} className="flex-row mb-2">
                <Ionicons name="sparkles-outline" size={16} color="#C8A96E" style={{ marginTop: 2, marginRight: 8 }} />
                <Text className="text-text-secondary font-body flex-1">{reason}</Text>
              </View>
            ))}
            {!!purchase.similarItems.length && (
              <Text className="text-warning font-body mt-2">
                You already own {purchase.similarItems.length} similar item{purchase.similarItems.length === 1 ? '' : 's'}.
              </Text>
            )}
            <Text className="text-text-tertiary font-body text-xs mt-4">{purchase.disclaimer}</Text>
          </Card>
        )}

        <Card className="mb-4">
          <Text className="text-text-secondary font-body">Wardrobe coverage</Text>
          <Text className="text-accent font-display text-3xl mt-1">{data.wardrobeCoverage}%</Text>
          <Text className="text-text-primary font-body mt-2">{data.totalItems} uploaded items analyzed</Text>
        </Card>

        <Text className="text-text-primary font-display text-xl mb-3">Your wardrobe</Text>
        <View className="flex-row flex-wrap gap-2 mb-6">
          {Object.entries(data.categoryCounts).map(([category, count]) => (
            <View key={category} className="bg-surface-raised border border-border rounded-full px-3 py-2">
              <Text className="text-text-primary font-body">{category}: {count}</Text>
            </View>
          ))}
        </View>

        <Text className="text-text-primary font-display text-xl mb-3">Dominant colours</Text>
        <View className="flex-row flex-wrap gap-2 mb-6">
          {data.dominantColors.map((color) => (
            <View key={color.name} className="bg-surface-raised border border-border rounded-full px-3 py-2">
              <Text className="text-text-primary font-body capitalize">{color.name} ({color.count})</Text>
            </View>
          ))}
        </View>

        <Text className="text-text-primary font-display text-xl mb-3">What to consider buying</Text>
        {data.recommendations.map((item) => (
          <Card key={`${item.category}-${item.title}`} className="mb-3">
            <View className="flex-row justify-between items-start">
              <Text className="text-text-primary font-body-semibold text-base flex-1">{item.title}</Text>
              <Text className={item.priority === 'high' ? 'text-destructive font-mono uppercase' : 'text-accent font-mono uppercase'}>
                {item.priority}
              </Text>
            </View>
            <Text className="text-text-secondary font-body mt-2">{item.reason}</Text>
            <Text className="text-text-tertiary font-mono text-xs mt-3">
              You own {item.owned} · useful baseline {item.suggestedMinimum}
            </Text>
          </Card>
        ))}

        {!data.recommendations.length && (
          <Card><Text className="text-text-primary font-body">Your wardrobe has balanced category coverage.</Text></Card>
        )}
        <Text className="text-text-tertiary font-body text-sm mt-4">{data.disclaimer}</Text>
      </ScrollView>
    </ScreenWrapper>
  );
}

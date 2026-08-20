import { useCallback, useMemo, forwardRef } from 'react';
import { View, Text } from 'react-native';
import GorhomBottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';

interface BottomSheetProps {
  children: React.ReactNode;
  title?: string;
  snapPoints?: string[];
  onClose?: () => void;
}

export const BottomSheet = forwardRef<GorhomBottomSheet, BottomSheetProps>(
  ({ children, title, snapPoints: customSnapPoints, onClose }, ref) => {
    const snapPoints = useMemo(() => customSnapPoints ?? ['50%', '85%'], [customSnapPoints]);

    const renderBackdrop = useCallback(
      (props: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.7} />
      ),
      [],
    );

    return (
      <GorhomBottomSheet
        ref={ref}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        onClose={onClose}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: '#1E1E1E' }}
        handleIndicatorStyle={{ backgroundColor: '#4A4A4A', width: 40 }}
      >
        <BottomSheetView style={{ flex: 1, paddingHorizontal: 16, paddingBottom: 32 }}>
          {title ? (
            <Text style={{ color: '#F5F5F0', fontSize: 20, marginBottom: 16 }}>{title}</Text>
          ) : null}
          {children}
        </BottomSheetView>
      </GorhomBottomSheet>
    );
  },
);

BottomSheet.displayName = 'BottomSheet';
export const AppBottomSheet = BottomSheet;

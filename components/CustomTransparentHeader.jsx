import React from 'react';
import { View } from 'react-native';
import { DrawerToggleButton } from '@react-navigation/drawer';
import { SafeAreaView } from 'react-native-safe-area-context';

// A simple component that only renders the drawer button
export default function CustomTransparentHeader() {
  return (
    // SafeAreaView is recommended to ensure content avoids the device notch
    <SafeAreaView>
      <View style={{ paddingLeft: 10  }}>
        <DrawerToggleButton />
      </View>
    </SafeAreaView>
  );
}

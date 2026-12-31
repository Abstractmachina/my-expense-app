import { NativeTabs } from 'expo-router/unstable-native-tabs';

import { NEON } from '@/lib/theme';

export default function AppTabs() {
  return (
    <NativeTabs
      backgroundColor={NEON.control}
      indicatorColor="transparent"
      rippleColor={NEON.option}
      tintColor={NEON.text}
      iconColor={{ default: NEON.muted, selected: NEON.text }}
      labelStyle={{
        default: { color: NEON.muted, fontFamily: 'Rajdhani-Medium', fontSize: 13 },
        selected: { color: NEON.text, fontFamily: 'Rajdhani-SemiBold', fontSize: 13 },
      }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require('@/assets/images/tabIcons/home.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="expenses">
        <NativeTabs.Trigger.Label>Expenses</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="creditcard" md="credit_card" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="hours">
        <NativeTabs.Trigger.Label>Hours</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="clock" md="schedule" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="climbing">
        <NativeTabs.Trigger.Label>Climbing</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="mountain.2" md="landscape" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

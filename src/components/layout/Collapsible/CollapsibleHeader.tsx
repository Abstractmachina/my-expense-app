import React, { PropsWithChildren } from 'react';
import { Pressable } from 'react-native';
import { useCollapsibleItem } from './CollapsibleItem';

type Props = {
  className?: string;
};

const CollapsibleHeader = ({ children, className }: PropsWithChildren<Props>) => {
  const { toggle, isOpen } = useCollapsibleItem();

  return (
    <Pressable
      onPress={toggle}
      className={className}
      accessibilityRole="button"
      accessibilityState={{ expanded: isOpen }}
    >
      {children}
    </Pressable>
  );
};

export default CollapsibleHeader;

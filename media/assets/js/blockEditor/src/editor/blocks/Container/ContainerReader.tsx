import React from 'react';

import { ReaderBlock } from '../../Reader/core';
import { BaseContainer } from './index';
import { ContainerProps } from '../../../documents/blocks/Container/ContainerPropsSchema';

export function ContainerReader({ style, props }: ContainerProps) {
  const { childrenIds, ...restProps } = props ?? {};
  return (
    <BaseContainer style={style} props={restProps}>
      {(childrenIds ?? []).map((childId) => (
        <ReaderBlock key={childId} id={childId} />
      ))}
    </BaseContainer>
  );
}

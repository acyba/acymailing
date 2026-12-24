import React, { useCallback } from 'react';

import { BaseContainer } from '../../../editor/blocks/Container';
import EditorChildrenIds from '../helpers/EditorChildrenIds';
import useChildrenChange from '../../../hooks/useChildrenChange';

import { ContainerProps } from './ContainerPropsSchema';

export default function ContainerEditor({ style, props }: ContainerProps) {
  const { childrenIds, ...restProps } = props ?? {};

  const buildData = useCallback(
    (data: Record<string, unknown>, ids: string[]) => ({
      ...data,
      props: { ...(data.props as Record<string, unknown>), childrenIds: ids },
    }),
    [],
  );
  const onChange = useChildrenChange('Container', buildData);

  return (
    <BaseContainer style={style} props={restProps}>
      <EditorChildrenIds childrenIds={childrenIds ?? []} onChange={onChange} />
    </BaseContainer>
  );
}

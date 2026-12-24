import React from 'react';

import { ReaderBlock } from '../../Reader/core';
import { BaseColumnsContainer, TColumn } from './index';
import { ColumnsContainerProps } from '../../../documents/blocks/ColumnsContainer/ColumnsContainerPropsSchema';

export function ColumnsContainerReader({ style, props }: ColumnsContainerProps) {
  const { columns, ...restProps } = props ?? {};
  let cols: TColumn[] | undefined;
  if (columns) {
    cols = columns.map((col) => col.childrenIds.map((childId) => <ReaderBlock key={childId} id={childId} />));
  }

  return <BaseColumnsContainer props={restProps} columns={cols} style={style} />;
}

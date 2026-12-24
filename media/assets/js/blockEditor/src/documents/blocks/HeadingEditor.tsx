import React from 'react';
import { HeadingProps, HeadingPropsSchema } from '../../editor/blocks/heading';
import { Heading } from '../../editor/blocks/heading';
import useEditableBlock from '../../hooks/useEditableBlock';

export default function HeadingEditor(props: HeadingProps) {
  const { editableRef, saveContent } = useEditableBlock({
    schema: HeadingPropsSchema,
    blockType: 'Heading',
    props,
  });

  return (
    <Heading
      style={props.style}
      props={props.props}
      editableRef={editableRef}
      editable
      onBlur={saveContent}
    />
  );
}

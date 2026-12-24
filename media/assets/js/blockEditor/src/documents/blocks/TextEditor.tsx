import React from 'react';
import { TextProps, TextPropsSchema } from '../../editor/blocks/text';
import { Text } from '../../editor/blocks/text';
import useEditableBlock from '../../hooks/useEditableBlock';

export default function TextEditor(props: TextProps) {
  const { editableRef, saveContent } = useEditableBlock({
    schema: TextPropsSchema,
    blockType: 'Text',
    props,
  });

  return (
    <Text
      style={props.style}
      props={props.props}
      editableRef={editableRef as React.RefObject<HTMLDivElement | null>}
      editable
      onBlur={saveContent}
    />
  );
}

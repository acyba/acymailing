import React from 'react';

import { Box, Typography } from '@mui/material';

import { TEditorBlock } from '../../../documents/editor/core';
import { setDocument, useDocument, useSelectedBlockId } from '../../../documents/editor/EditorContext';

import ButtonSidebarPanel from './input-panels/ButtonSidebarPanel';
import ColumnsContainerSidebarPanel from './input-panels/ColumnsContainerSidebarPanel';
import ContainerSidebarPanel from './input-panels/ContainerSidebarPanel';
import DividerSidebarPanel from './input-panels/DividerSidebarPanel';
import MenuSidebarPanel from './input-panels/MenuSidebarPanel';
import FollowSidebarPanel from './input-panels/FollowSidebarPanel';
import VideoSidebarPanel from './input-panels/VideoSidebarPanel';
import EmailLayoutSidebarPanel from './input-panels/EmailLayoutSidebarPanel';
import HeadingSidebarPanel from './input-panels/HeadingSidebarPanel';
import HtmlSidebarPanel from './input-panels/HtmlSidebarPanel';
import ImageSidebarPanel from './input-panels/ImageSidebarPanel';
import SpacerSidebarPanel from './input-panels/SpacerSidebarPanel';
import TextSidebarPanel from './input-panels/TextSidebarPanel';
import DynamicContentSidebarPanel from './input-panels/DynamicContentSidebarPanel';
import SplitIntoColumns from './SplitIntoColumns';

function renderMessage(val: string) {
  return (
    <Box sx={{ m: 3, p: 1, border: '1px dashed', borderColor: 'divider' }}>
      <Typography color="text.secondary">{val}</Typography>
    </Box>
  );
}

export default function ConfigurationPanel() {
  const document = useDocument();
  const selectedBlockId = useSelectedBlockId();

  if (!selectedBlockId) {
    return renderMessage(t('ACYM_CLICK_BLOCK_TO_INSPECT'));
  }
  const block = document[selectedBlockId];
  if (!block) {
    return renderMessage(t('ACYM_BLOCK_ID_X_NOT_FOUND').replace('%s', selectedBlockId));
  }

  const setBlock = (conf: TEditorBlock) => setDocument({ [selectedBlockId]: conf });
  const { data, type } = block;

  const renderPanel = () => {
    switch (type) {
      case 'Button':
        return <ButtonSidebarPanel key={selectedBlockId} data={data} setData={(data) => setBlock({ type, data })} />;
      case 'ColumnsContainer':
        return (
          <ColumnsContainerSidebarPanel key={selectedBlockId} data={data} setData={(data) => setBlock({ type, data })} />
        );
      case 'Container':
        return <ContainerSidebarPanel key={selectedBlockId} data={data} setData={(data) => setBlock({ type, data })} />;
      case 'Divider':
        return <DividerSidebarPanel key={selectedBlockId} data={data} setData={(data) => setBlock({ type, data })} />;
      case 'Menu':
        return <MenuSidebarPanel key={selectedBlockId} data={data} setData={(data) => setBlock({ type, data })} />;
      case 'Follow':
        return <FollowSidebarPanel key={selectedBlockId} data={data} setData={(data) => setBlock({ type, data })} />;
      case 'Video':
        return <VideoSidebarPanel key={selectedBlockId} data={data} setData={(data) => setBlock({ type, data })} />;
      case 'Heading':
        return <HeadingSidebarPanel key={selectedBlockId} data={data} setData={(data) => setBlock({ type, data })} />;
      case 'Html':
        return <HtmlSidebarPanel key={selectedBlockId} data={data} setData={(data) => setBlock({ type, data })} />;
      case 'Image':
        return <ImageSidebarPanel key={selectedBlockId} data={data} setData={(data) => setBlock({ type, data })} />;
      case 'EmailLayout':
        return <EmailLayoutSidebarPanel key={selectedBlockId} data={data} setData={(data) => setBlock({ type, data })} />;
      case 'Spacer':
        return <SpacerSidebarPanel key={selectedBlockId} data={data} setData={(data) => setBlock({ type, data })} />;
      case 'Text':
        return <TextSidebarPanel key={selectedBlockId} data={data} setData={(data) => setBlock({ type, data })} />;
      case 'DynamicContent':
        return (
          <DynamicContentSidebarPanel key={selectedBlockId} data={data} setData={(data) => setBlock({ type, data })} />
        );
      default:
        return <pre>{JSON.stringify(block, null, '  ')}</pre>;
    }
  };

  // The layout of a ColumnsContainer is edited in its own panel, and the email itself is not a block to split
  const canSplit = type !== 'ColumnsContainer' && type !== 'EmailLayout';

  return (
    <>
      {canSplit && <SplitIntoColumns blockId={selectedBlockId} />}
      {renderPanel()}
    </>
  );
}

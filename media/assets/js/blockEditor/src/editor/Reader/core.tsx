import React, { createContext, useContext } from 'react';
import { z } from 'zod';

import { Button, ButtonPropsSchema } from '../blocks/button';
import { Divider, DividerPropsSchema } from '../blocks/divider';
import { Menu, MenuPropsSchema } from '../blocks/menu';
import { Follow, FollowProps, FollowPropsSchema } from '../blocks/follow';
import { Video, VideoProps, VideoPropsSchema } from '../blocks/video';
import { usePhpConfigOptional } from '../../PhpConfigContext';
import { Heading, HeadingPropsSchema } from '../blocks/heading';
import { Html, HtmlPropsSchema } from '../blocks/html';
import { Image, ImagePropsSchema } from '../blocks/image';
import { Spacer, SpacerPropsSchema } from '../blocks/spacer';
import { Text, TextPropsSchema } from '../blocks/text';
import { DynamicContentReader, DynamicContentPropsSchema } from '../blocks/DynamicContent';
import {
  buildBlockComponent,
  buildBlockConfigurationDictionary,
  buildBlockConfigurationSchema,
} from '../../document-core/';

// The three container blocks are the only ones whose schema does not live beside their renderer:
// the editor needs `childrenIds` / `columns` in the same object, so document and renderer share one
// schema under `documents/blocks`, and only the Component below differs between the two dictionaries.
import ColumnsContainerPropsSchema from '../../documents/blocks/ColumnsContainer/ColumnsContainerPropsSchema';
import { ColumnsContainerReader } from '../blocks/ColumnsContainer/ColumnsContainerReader';
import ContainerPropsSchema from '../../documents/blocks/Container/ContainerPropsSchema';
import { ContainerReader } from '../blocks/Container/ContainerReader';
import EmailLayoutPropsSchema from '../../documents/blocks/EmailLayout/EmailLayoutPropsSchema';
import EmailLayoutReader from '../blocks/EmailLayout/EmailLayoutReader';

// Follow degrades to relative icon paths without a mediaUrl, which is far better than throwing:
// the Reader is also used by renderToStaticMarkup, where there is no provider unless the caller
// passes one explicitly.
function FollowReader(props: FollowProps) {
  const config = usePhpConfigOptional();
  return <Follow {...props} mediaUrl={config?.mediaUrl} socialIcons={config?.socialIcons} socialNames={config?.socialNames} />;
}

// Without a thumbnail the editor shows a placeholder: the email gets nothing rather than that grey box
function VideoReader(props: VideoProps) {
  return props.props?.thumbnailUrl ? <Video {...props} /> : <></>;
}

const ReaderContext = createContext<TReaderDocument>({});

function useReaderDocument() {
  return useContext(ReaderContext);
}

const READER_DICTIONARY = buildBlockConfigurationDictionary({
  ColumnsContainer: {
    schema: ColumnsContainerPropsSchema,
    Component: ColumnsContainerReader,
  },
  Container: {
    schema: ContainerPropsSchema,
    Component: ContainerReader,
  },
  EmailLayout: {
    schema: EmailLayoutPropsSchema,
    Component: EmailLayoutReader,
  },
  Button: {
    schema: ButtonPropsSchema,
    Component: Button,
  },
  Divider: {
    schema: DividerPropsSchema,
    Component: Divider,
  },
  Menu: {
    schema: MenuPropsSchema,
    Component: Menu,
  },
  Follow: {
    schema: FollowPropsSchema,
    Component: FollowReader,
  },
  Video: {
    schema: VideoPropsSchema,
    Component: VideoReader,
  },
  Heading: {
    schema: HeadingPropsSchema,
    Component: Heading,
  },
  Html: {
    schema: HtmlPropsSchema,
    Component: Html,
  },
  Image: {
    schema: ImagePropsSchema,
    Component: Image,
  },
  Spacer: {
    schema: SpacerPropsSchema,
    Component: Spacer,
  },
  Text: {
    schema: TextPropsSchema,
    Component: Text,
  },
  DynamicContent: {
    schema: DynamicContentPropsSchema,
    Component: DynamicContentReader,
  },
});

export const ReaderBlockSchema = buildBlockConfigurationSchema(READER_DICTIONARY);
export type TReaderBlock = z.infer<typeof ReaderBlockSchema>;

export const ReaderDocumentSchema = z.record(z.string(), ReaderBlockSchema);
export type TReaderDocument = Record<string, TReaderBlock>;

const BaseReaderBlock = buildBlockComponent(READER_DICTIONARY);

export type TReaderBlockProps = { id: string };
export function ReaderBlock({ id }: TReaderBlockProps) {
  const document = useReaderDocument();
  return <BaseReaderBlock {...document[id]} />;
}

export type TReaderProps = {
  document: Record<string, z.infer<typeof ReaderBlockSchema>>;
  rootBlockId: string;
};
export default function Reader({ document, rootBlockId }: TReaderProps) {
  return (
    <ReaderContext.Provider value={document}>
      <ReaderBlock id={rootBlockId} />
    </ReaderContext.Provider>
  );
}

import React from 'react';
import {z} from 'zod';

import {Button, ButtonPropsSchema} from '../../editor/blocks/button';
import {Divider, DividerPropsSchema} from '../../editor/blocks/divider';
import {Menu, MenuPropsSchema} from '../../editor/blocks/menu';
import {Follow, FollowProps, FollowPropsSchema} from '../../editor/blocks/follow';
import {Video, VideoPropsSchema} from '../../editor/blocks/video';
import {usePhpConfig} from '../../PhpConfigContext';
import {HeadingPropsSchema} from '../../editor/blocks/heading';
import HeadingEditor from '../blocks/HeadingEditor';
import {Html, HtmlPropsSchema} from '../../editor/blocks/html';
import {Image, ImagePropsSchema} from '../../editor/blocks/image';
import {Spacer, SpacerPropsSchema} from '../../editor/blocks/spacer';
import {TextPropsSchema} from '../../editor/blocks/text';
import TextEditor from '../blocks/TextEditor';
import {
    buildBlockComponent,
    buildBlockConfigurationDictionary,
    buildBlockConfigurationSchema,
} from '../../document-core/';

import ColumnsContainerEditor from '../blocks/ColumnsContainer/ColumnsContainerEditor';
import ColumnsContainerPropsSchema from '../blocks/ColumnsContainer/ColumnsContainerPropsSchema';
import ContainerEditor from '../blocks/Container/ContainerEditor';
import ContainerPropsSchema from '../blocks/Container/ContainerPropsSchema';
import EmailLayoutEditor from '../blocks/EmailLayout/EmailLayoutEditor';
import EmailLayoutPropsSchema from '../blocks/EmailLayout/EmailLayoutPropsSchema';
import { DynamicContent, DynamicContentPropsSchema } from '../../editor/blocks/DynamicContent';
import EditorBlockWrapper from '../blocks/helpers/block-wrappers/EditorBlockWrapper';

function FollowEditor(props: FollowProps) {
    const {mediaUrl, socialIcons, socialNames} = usePhpConfig();
    return <Follow {...props} mediaUrl={mediaUrl} socialIcons={socialIcons} socialNames={socialNames} />;
}

const EDITOR_DICTIONARY = buildBlockConfigurationDictionary({
    Button: {
        schema: ButtonPropsSchema,
        Component: (props) => (
            <EditorBlockWrapper>
                <Button {...props} />
            </EditorBlockWrapper>
        ),
    },
    Container: {
        schema: ContainerPropsSchema,
        Component: (props) => (
            <EditorBlockWrapper>
                <ContainerEditor {...props} />
            </EditorBlockWrapper>
        ),
    },
    ColumnsContainer: {
        schema: ColumnsContainerPropsSchema,
        Component: (props) => (
            <EditorBlockWrapper>
                <ColumnsContainerEditor {...props} />
            </EditorBlockWrapper>
        ),
    },
    Heading: {
        schema: HeadingPropsSchema,
        Component: (props) => (
            <EditorBlockWrapper>
                <HeadingEditor {...props} />
            </EditorBlockWrapper>
        ),
    },
    Html: {
        schema: HtmlPropsSchema,
        Component: (props) => (
            <EditorBlockWrapper>
                <Html {...props} />
            </EditorBlockWrapper>
        ),
    },
    Image: {
        schema: ImagePropsSchema,
        Component: (data) => {
            const props = {
                ...data,
                props: {
                    ...data.props,
                    url: data.props?.url ?? 'https://placehold.co/600x400@2x/F8F8F8/CCC?text=Your%20image',
                },
            };
            return (
                <EditorBlockWrapper>
                    <Image {...props} />
                </EditorBlockWrapper>
            );
        },
    },
    Text: {
        schema: TextPropsSchema,
        Component: (props) => (
            <EditorBlockWrapper>
                <TextEditor {...props} />
            </EditorBlockWrapper>
        ),
    },
    EmailLayout: {
        schema: EmailLayoutPropsSchema,
        Component: (p) => <EmailLayoutEditor {...p} />,
    },
    Spacer: {
        schema: SpacerPropsSchema,
        Component: (props) => (
            <EditorBlockWrapper>
                <Spacer {...props} />
            </EditorBlockWrapper>
        ),
    },
    Divider: {
        schema: DividerPropsSchema,
        Component: (props) => (
            <EditorBlockWrapper>
                <Divider {...props} />
            </EditorBlockWrapper>
        ),
    },
    Menu: {
        schema: MenuPropsSchema,
        Component: (props) => (
            <EditorBlockWrapper>
                <Menu {...props} />
            </EditorBlockWrapper>
        ),
    },
    Follow: {
        schema: FollowPropsSchema,
        Component: (props) => (
            <EditorBlockWrapper>
                <FollowEditor {...props} />
            </EditorBlockWrapper>
        ),
    },
    Video: {
        schema: VideoPropsSchema,
        Component: (props) => (
            <EditorBlockWrapper>
                <Video {...props} />
            </EditorBlockWrapper>
        ),
    },
    DynamicContent: {
        schema: DynamicContentPropsSchema,
        Component: (props) => (
            <EditorBlockWrapper>
                <DynamicContent {...props} />
            </EditorBlockWrapper>
        ),
    },
});

export const EditorBlock = buildBlockComponent(EDITOR_DICTIONARY);
export const EditorBlockSchema = buildBlockConfigurationSchema(EDITOR_DICTIONARY);
export const EditorConfigurationSchema = z.record(z.string(), EditorBlockSchema);

export type TEditorBlock = z.infer<typeof EditorBlockSchema>;
export type TEditorConfiguration = Record<string, TEditorBlock>;

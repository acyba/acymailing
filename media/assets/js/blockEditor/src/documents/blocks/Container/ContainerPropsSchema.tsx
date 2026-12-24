import { z } from 'zod';

import { BaseContainerPropsSchema } from '../../../editor/blocks/Container';

const BasePropsShape = BaseContainerPropsSchema.shape.props?.unwrap().unwrap().shape ?? {};

const ContainerPropsSchema = z.object({
  style: BaseContainerPropsSchema.shape.style,
  props: z
    .object({
      ...BasePropsShape,
      childrenIds: z.array(z.string()).optional().nullable(),
    })
    .optional()
    .nullable(),
});

export default ContainerPropsSchema;

export type ContainerProps = z.infer<typeof ContainerPropsSchema>;

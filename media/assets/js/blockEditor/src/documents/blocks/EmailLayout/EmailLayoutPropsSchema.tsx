import { z } from 'zod';
import { COLOR_SCHEMA, FONT_FAMILY_SCHEMA, zBackground, zBackdrop } from '../helpers/zod';

const EmailLayoutPropsSchema = z.object({
  backdropColor: COLOR_SCHEMA,
  borderColor: COLOR_SCHEMA,
  borderRadius: z.number().optional().nullable(),
  canvasColor: COLOR_SCHEMA,
  textColor: COLOR_SCHEMA,
  fontFamily: FONT_FAMILY_SCHEMA,
  childrenIds: z.array(z.string()).optional().nullable(),
  // `background*` paints the 580px canvas, `backdrop*` the full-width wrapper behind it. Both inline:
  // several email clients drop a <style> block in <head>.
  ...zBackground(),
  ...zBackdrop(),
});

export default EmailLayoutPropsSchema;

export type EmailLayoutProps = z.infer<typeof EmailLayoutPropsSchema>;

type TPadding = { top: number; bottom: number; left: number; right: number };

export type TStyle = {
  backgroundColor?: string | null;
  borderColor?: string | null;
  borderRadius?: number | null;
  borderWidth?: number | null;
  color?: string | null;
  fontFamily?: string | null;
  fontSize?: number | null;
  fontWeight?: string | null;
  padding?: TPadding | null;
  textAlign?: string | null;
};

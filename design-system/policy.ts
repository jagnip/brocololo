import type { StyleContract } from "./types";

// Match one complete utility, including these existing responsive variants.
// State/descendant variants are not implicitly granted by the layout contract.
export const layoutClasses = [
  "^(?:(?:sm|md|lg|xl|2xl|max-sm|max-md|max-lg|max-xl|pointer-coarse):)*(?:-?m[trblxyse]?|w|min-w|max-w|h|min-h|max-h|size|basis|gap(?:-[xy])?|space-[xy]|inset(?:-[xy])?|top|right|bottom|left|start|end|order|z|col-(?:span|start|end)|row-(?:span|start|end))-(?:[0-9]+(?:\\.[0-9]+)?|[0-9]+/[0-9]+|auto|full|screen|svh|dvh|svw|dvw|min|max|fit|none|px|gutter|block|item|tight|comfort|cozy|nest|sheet|card-x|card-y|empty-x|empty-y)$",
  "^(?:(?:sm|md|lg|xl|2xl|max-sm|max-md|max-lg|max-xl|pointer-coarse):)*(?:block|inline|inline-block|flex|inline-flex|grid|inline-grid|hidden|contents|relative|absolute|fixed|sticky|static|isolate|sr-only|not-sr-only|grow|grow-0|shrink|shrink-0|flex-(?:1|auto|initial|none|row|row-reverse|col|col-reverse|wrap|wrap-reverse|nowrap)|items-(?:start|end|center|baseline|stretch)|justify-(?:start|end|center|between|around|evenly|stretch)|self-(?:auto|start|end|center|stretch|baseline)|place-items-(?:start|end|center|stretch)|grid-cols-[0-9]+|grid-rows-[0-9]+|overflow(?:-[xy])?-(?:auto|hidden|clip|visible|scroll)|overscroll(?:-[xy])?-(?:auto|contain|none))$",
];

export const layoutStyles = [
  "margin", "marginTop", "marginRight", "marginBottom", "marginLeft",
  "marginInline", "marginInlineStart", "marginInlineEnd", "marginBlock",
  "marginBlockStart", "marginBlockEnd", "width", "minWidth", "maxWidth",
  "height", "minHeight", "maxHeight", "display", "position", "top", "right",
  "bottom", "left", "inset", "insetInline", "insetBlock", "zIndex", "flex",
  "flexBasis", "flexGrow", "flexShrink", "flexDirection", "flexWrap", "order",
  "alignItems", "alignSelf", "justifyContent", "gap", "rowGap", "columnGap",
  "gridTemplateColumns", "gridTemplateRows", "gridColumn", "gridRow",
  "overflow", "overflowX", "overflowY", "isolation",
];

export const layoutOnly = {
  allowedClasses: layoutClasses,
  allowedStyles: layoutStyles,
} satisfies StyleContract;

export const compositionSpacing =
  "^(?:(?:sm|md|lg|xl|2xl):)*p[trblxyse]?-(?:[0-9]+(?:\\.[0-9]+)?|px|gutter|block|item|tight|comfort|cozy|nest|sheet|card-x|card-y|empty-x|empty-y)$";

export const badgeDetails = [
  "^tabular-nums$",
  "^text-muted-foreground$",
];

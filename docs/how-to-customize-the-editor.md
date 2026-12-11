##### Getting started / Editor customization

## How to customize the editor
You can use CSS variables to make editor contents fit your own needs

| **Variable** | **Description** | **CSS Property Type** | **Default** |
| :---:  | :---: | :---: | :---: |
| `--g-md-toolbar-padding` | Toolbar padding | padding | 0px |
| `--g-md-toolbar-sticky-padding` | Toolbar padding in sticky mode | padding | -4px |
| `--g-md-toolbar-sticky-inset` | Toolbar inset in sticky mode | inset | -4px |
| `--g-md-toolbar-sticky-offset` | Toolbar offset in sticky mode | top | 0px |
| `--g-md-toolbar-sticky-top-gap` | Extra space above the sticky toolbar | top | 8px |
| `--g-md-toolbar-sticky-border` | Toolbar border in sticky mode | border | 1px solid var(--g-color-line-generic-solid) |
| `--g-md-editor-padding` | Editor contents padding | padding | 0px |

The sticky toolbar's final `top` is the sum of `--g-md-toolbar-sticky-offset` and `--g-md-toolbar-sticky-top-gap`.
Set `--g-md-toolbar-sticky-top-gap: 0px` to remove the extra space.

## Mobile mode

Pass `mobile` to the UIKit `Provider` above the component that calls `useMarkdownEditor`.
The editor reads this value when it creates an instance. Desktop mode is the default.

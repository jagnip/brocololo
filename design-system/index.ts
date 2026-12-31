import { alertDialogMeta } from "./alert-dialog.meta";
import { alertMeta } from "./alert.meta";
import { avatarMeta } from "./avatar.meta";
import { badgeMeta } from "./badge.meta";
import { breadcrumbSelectMeta } from "./breadcrumb-select.meta";
import { breadcrumbMeta } from "./breadcrumb.meta";
import { breadcrumbsMeta } from "./breadcrumbs.meta";
import { buttonGroupMeta } from "./button-group.meta";
import { buttonMeta } from "./button.meta";
import { calendarRacMeta } from "./calendar-rac.meta";
import { cardMeta } from "./card.meta";
import { checkboxMeta } from "./checkbox.meta";
import { collapsibleMeta } from "./collapsible.meta";
import { commandMeta } from "./command.meta";
import { datePickerRacMeta } from "./date-picker-rac.meta";
import { datefieldRacMeta } from "./datefield-rac.meta";
import { dialogMeta } from "./dialog.meta";
import { drawerMeta } from "./drawer.meta";
import { dropdownMenuMeta } from "./dropdown-menu.meta";
import { fieldTriggerMeta } from "./field-trigger.meta";
import { fieldMeta } from "./field.meta";
import { formMeta } from "./form.meta";
import { inputMeta } from "./input.meta";
import { labelMeta } from "./label.meta";
import { multiselectMeta } from "./multiselect.meta";
import { navigationMenuMeta } from "./navigation-menu.meta";
import { popoverMeta } from "./popover.meta";
import { quantityStepperMeta } from "./quantity-stepper.meta";
import { searchableSelectWithActionMeta } from "./searchable-select-with-action.meta";
import { searchableSelectMeta } from "./searchable-select.meta";
import { searchfieldMeta } from "./searchfield.meta";
import { segmentedControlMeta } from "./segmented-control.meta";
import { segmentedFilterButtonMeta } from "./segmented-filter-button.meta";
import { selectMeta } from "./select.meta";
import { separatorMeta } from "./separator.meta";
import { settingGridFieldMeta } from "./setting-grid-field.meta";
import { sheetMeta } from "./sheet.meta";
import { sidebarMeta } from "./sidebar.meta";
import { skeletonMeta } from "./skeleton.meta";
import { sonnerMeta } from "./sonner.meta";
import { switchMeta } from "./switch.meta";
import { tabsMeta } from "./tabs.meta";
import { textareaMeta } from "./textarea.meta";
import { textfieldMeta } from "./textfield.meta";
import { tooltipMeta } from "./tooltip.meta";
import type { ComponentMeta } from "./types";

export type { ComponentMeta, PolicyStatus, StyleContract } from "./types";

/** Data-only entry point for validation; deliberately never imports runtime UI. */
export const componentMetadata: ComponentMeta[] = [
  alertDialogMeta, alertMeta, avatarMeta, badgeMeta, breadcrumbSelectMeta,
  breadcrumbMeta, breadcrumbsMeta, buttonGroupMeta, buttonMeta, calendarRacMeta, cardMeta,
  checkboxMeta, collapsibleMeta, commandMeta, datePickerRacMeta, datefieldRacMeta,
  dialogMeta, drawerMeta, dropdownMenuMeta, fieldTriggerMeta, fieldMeta, formMeta, inputMeta,
  labelMeta, multiselectMeta, navigationMenuMeta, popoverMeta, quantityStepperMeta,
  searchableSelectWithActionMeta, searchableSelectMeta, searchfieldMeta,
  segmentedControlMeta, segmentedFilterButtonMeta, selectMeta, separatorMeta,
  settingGridFieldMeta, sheetMeta, sidebarMeta, skeletonMeta, sonnerMeta,
  switchMeta, tabsMeta, textareaMeta, textfieldMeta, tooltipMeta,
];

import {
  IconButton,
  type IconButtonProps,
} from '../../../../../Button/index.js';
import classes from './TriggerButton.module.css';
import { useDataGridMeta } from '../../../../DataGridContext.js';

export function TriggerButton(props: IconButtonProps) {
  const { isLoading } = useDataGridMeta();

  return (
    <IconButton
      className={classes.base}
      {...props}
      isLoading={isLoading}
      size="s"
    />
  );
}

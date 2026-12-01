import {
  IconButton,
  type IconButtonProps,
} from '../../../../../Button/index.js';
import classes from './TriggerButton.module.css';
import { useDataGridContext } from '../../../../DataGridContext.js';

export function TriggerButton(props: IconButtonProps) {
  const { isLoading } = useDataGridContext();

  return (
    <IconButton
      className={classes.base}
      {...props}
      isLoading={isLoading}
      size="s"
    />
  );
}

import type { ChangeEventHandler } from 'react';

import { Form, FormGroup, Input, Label } from '@/components/common/FormControls';

type SwitchProps = {
  id: string;
  label?: string;
  state?: boolean;
  onChange: ChangeEventHandler<HTMLInputElement>;
};

function Switch(props: SwitchProps) {
  const { label, state, onChange, id } = props;
  return (
    <Form>
      <FormGroup switch>
        <Input type="switch" checked={state} onChange={onChange} id={id} role="switch" />
        <Label check htmlFor={id}>
          {label}
        </Label>
      </FormGroup>
    </Form>
  );
}

export default Switch;

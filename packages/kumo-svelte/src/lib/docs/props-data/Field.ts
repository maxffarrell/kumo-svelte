import type { PropRow } from '../prop-types';

export default [
  { prop: 'label', type: 'string | Snippet', description: 'Visible label for the control.' },
  { prop: 'labelFor', type: 'string', description: 'ID of the associated control.' },
  { prop: 'description', type: 'string | Snippet', description: 'Help text below the control.' },
  { prop: 'error', type: 'string | { message, match }', description: 'Validation message and optional validity condition.' }
] satisfies PropRow[];

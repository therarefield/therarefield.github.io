/** Text from a dictionary, where **double stars** mark bold. */
export const Rich = ({ children }: { children: string }) =>
  children.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))

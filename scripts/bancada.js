export const fill = (input) => input.style.setProperty('--fill', `${((input.value - input.min) / (input.max - input.min)) * 100}%`);

export function announcer(status) {
  let clear = 0;
  return (message) => {
    status.textContent = message;
    clearTimeout(clear);
    clear = setTimeout(() => { status.textContent = ''; }, 4000);
  };
}

export function offer(file, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

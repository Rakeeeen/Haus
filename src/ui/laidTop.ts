/** Where something is laid out in the document, whatever a transform (a page still sliding in) is doing to it just now. */
export function laidTop(element: HTMLElement | null): number {
  let top = 0;
  for (let box = element; box; box = box.offsetParent as HTMLElement | null) top += box.offsetTop;
  return top;
}

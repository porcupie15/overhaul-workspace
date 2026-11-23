const headers = [
 'Level', 'Material number', 'Drawing number', 'Sorting term', 'English designation',
 'Quantity', 'Unit', 'Inspection result', 'Spare parts recommendation', 'Comment inspection result',
 'Order no.', 'Order pos.', 'Spare parts ordered', 'Supplied by customer',
 'Overhauled quantity', 'Maintenance result', 'Comment overhaul'
];

export function inspectionWorkbook(machine, year, selections) {
 const row = () => Array(headers.length).fill('');
 const machineRow = row();
 machineRow[4] = machine;
 machineRow[9] = 'Inspection year ' + year;
 const rows = [headers, machineRow];
 const categories = new Map();
 for (const selection of selections) {
  const category = selection.part.category || '';
  if (!categories.has(category)) categories.set(category, []);
  categories.get(category).push(selection);
 }
 for (const [category, parts] of categories) {
  if (category) {
   const categoryRow = row();
   categoryRow[4] = category;
   rows.push(categoryRow);
  }
  for (const {part, quantity} of parts) {
   const item = row();
   item[1] = String(part.material);
   item[4] = part.designation;
   item[5] = part.quantity ?? '';
   item[8] = Number(quantity);
   rows.push(item);
  }
 }
 const safeMachine = machine.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_');
 return {
  filename: 'INSPECTION ' + safeMachine + '.xlsx',
  sheets: [{name:'Parts for overhaul', rows, widths:[10,21,18,16,43,14,12,19,24,28,18,16,20,20,21,21,26], filter:false}]
 };
}

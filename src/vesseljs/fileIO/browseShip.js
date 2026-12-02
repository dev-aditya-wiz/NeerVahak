//@EliasHasle
export function browseShip(callback) {
	const input = document.createElement('input');
	input.type = 'file';
	input.accept = '.json,application/json';
	input.addEventListener('change', (e) => {
		const file = e.target.files[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = () => {
			try {
				const data = JSON.parse(reader.result);
				callback(data);
			} catch (err) {
				console.error('Failed to parse ship file:', err);
			}
		};
		reader.readAsText(file);
	});
	document.body.appendChild(input);
	input.click();
	document.body.removeChild(input);
}
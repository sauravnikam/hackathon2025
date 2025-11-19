let map = L.map('map').setView([28.7041, 77.1025], 12);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

let points = [];
let markers = [];
let routeLine = null;
let depotMarker = null;

function addPoint() {
    const val = document.getElementById("point").value.trim();
    if (!val) return alert("Please enter coordinates!");
    const parts = val.split(",");
    if (parts.length !== 2) return alert("Enter valid lat,lng format");
    const lat = parseFloat(parts[0]);
    const lng = parseFloat(parts[1]);
    if (isNaN(lat) || isNaN(lng)) return alert("Coordinates must be numbers");
    points.push({ lat, lng });
    updateMap();
    document.getElementById("point").value = "";
}

function clearAll() {
    points = [];
    markers.forEach(m => map.removeLayer(m));
    markers = [];
    if (routeLine) map.removeLayer(routeLine);
    if (depotMarker) map.removeLayer(depotMarker);
    routeLine = null;
    depotMarker = null;
    document.getElementById("dist").innerText = "0";
    document.getElementById("emission").innerText = "0";
}

function updateMap() {
    markers.forEach(m => map.removeLayer(m));
    markers = [];
    points.forEach(p => {
        let m = L.marker([p.lat, p.lng]).addTo(map);
        markers.push(m);
    });
}

function distance(a, b) {
    const R = 6371;
    const dLat = (b.lat - a.lat) * Math.PI / 180;
    const dLng = (b.lng - a.lng) * Math.PI / 180;
    const lat1 = a.lat * Math.PI / 180;
    const lat2 = b.lat * Math.PI / 180;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
}

function optimizeRoute() {
    const depotVal = document.getElementById("depot").value.trim();
    if (!depotVal) return alert("Enter depot coordinates!");
    const parts = depotVal.split(",");
    if (parts.length !== 2) return alert("Depot must be lat,lng");
    const depot = { lat: parseFloat(parts[0]), lng: parseFloat(parts[1]) };
    if (isNaN(depot.lat) || isNaN(depot.lng)) return alert("Depot coordinates must be numbers");

    // Show depot marker
    if (depotMarker) map.removeLayer(depotMarker);
    depotMarker = L.marker([depot.lat, depot.lng], { icon: L.icon({ iconUrl: 'https://cdn-icons-png.flaticon.com/512/684/684908.png', iconSize: [32, 32] }) }).addTo(map);

    let unvisited = [...points];
    let route = [depot];
    let current = depot;

    while (unvisited.length) {
        unvisited.sort((a, b) => distance(current, a) - distance(current, b));
        const next = unvisited.shift();
        route.push(next);
        current = next;
    }

    route.push(depot);

    const latlngs = route.map(p => [p.lat, p.lng]);
    if (routeLine) map.removeLayer(routeLine);
    routeLine = L.polyline(latlngs, { weight: 4, color: "#1A76FF" }).addTo(map);

    let total = 0;
    for (let i = 0; i < route.length - 1; i++) total += distance(route[i], route[i + 1]);

    document.getElementById("dist").innerText = total.toFixed(2);
    document.getElementById("emission").innerText = (total * 150).toFixed(0);

    chart.data.labels = route.map((_, i) => `Stop ${i}`);
    chart.data.datasets[0].data = route.map(() => Math.random() * 200 + 50);
    chart.update();
}

const chart = new Chart(document.getElementById("chart"), {
    type: "line",
    data: { labels: [], datasets: [{ data: [], borderColor: "#1CC8FE", borderWidth: 3 }] }
});
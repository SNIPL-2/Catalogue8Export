const BASE_URL = "https://script.google.com/macros/s/AKfycbzSi04lDv4-A4zEboLoAZFqhoYNJ3SWgdYtSIMh2eIRZk6J3PZwpk-6CVDEY0dwdFs/exec"; // your web app URL

const DATA_URL = `${BASE_URL}?sheet=Data`;
const IMAGE_URL = `${BASE_URL}?sheet=Images`;
const CATEGORY_URL = `${BASE_URL}?sheet=Categories`; // optional if you use Categories tab later

let imageMap = {};

Promise.all([
  fetch(DATA_URL).then(res => res.text()),
  fetch(IMAGE_URL).then(res => res.text())
])
.then(([dataText, imageText]) => {
  const dataParsed = Papa.parse(dataText, { header: true }).data;
  const imageParsed = Papa.parse(imageText, { header: true }).data;

  const filteredData = dataParsed.filter(row => row["Item Code"] && row["Variant Code"]);
  imageParsed.forEach(row => {
    if (row["Item Code"] && row["Image URL"]) {
      imageMap[row["Item Code"]] = row["Image URL"];
    }
  });

  renderCatalogue(filteredData);
})
.catch(err => {
  document.getElementById("catalogue").innerHTML = "<p>❌ Failed to load data.</p>";
});

// ✅ Formatter for Price
function formatPrice(value) {
  let num = parseFloat(value);
  if (isNaN(num)) return value; // keep as is if not a number
  return `$${num.toFixed(2)}`;
}

function renderCatalogue(data) {
  const container = document.getElementById("catalogue");
  const categorySelect = document.getElementById("categorySelect");
  const categories = [...new Set(data.map(item => item["Category"]))];

  categories.forEach(cat => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    categorySelect.appendChild(opt);
  });

  categorySelect.addEventListener("change", () => {
    const selected = categorySelect.value;
    const filtered = data.filter(row => row["Category"] === selected);
    const itemsGrouped = groupBy(filtered, "Item Code");

    container.innerHTML = "";

    Object.entries(itemsGrouped).forEach(([itemCode, entries]) => {
      const block = document.createElement("div");
      block.className = "item-block";

      const img = document.createElement("img");
      img.src = imageMap[itemCode] || "default.jpg";
      img.alt = itemCode;
      img.className = "item-image";

      const name = entries[0]["Item Name"];
      const specs = entries[0]["Specs"];

      block.innerHTML += `
        <div class="item-header">
          <div class="item-meta">
            <span><strong>Item Code:</strong> ${entries[0]["Item Code"]}</span>
            <span><strong>HSN Code:</strong> ${entries[0]["HSN Code"]}</span>
          </div>
          <div class="item-name">${name}</div>
        </div>
      `;
      block.appendChild(img);
      block.innerHTML += `<p><em>${specs}</em></p>`;

      const table = document.createElement("table");
      table.innerHTML = `
        <tr>
          <th>Variant Code</th>
          <th>Description</th>
          <th>Price/Unit</th>
          <th>Unit</th>
          <th>MOQ</th>
          <th>WhatsApp</th>
        </tr>
      `;

      entries.forEach(entry => {
        const formattedPrice = formatPrice(entry["Price/Unit"]);
        const msg = encodeURIComponent(
          `Hi, I’m interested in this tool:\nItem: ${name}\nVariant Code: ${entry["Variant Code"]}\nDescription: ${entry["Description"]}\nPrice: ${formattedPrice}`
        );

        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${entry["Variant Code"]}</td>
          <td>${entry["Description"]}</td>
          <td>${formattedPrice}</td>
          <td>${entry["Unit"]}</td>
          <td>${entry["MOQ"]}</td>
          <td><a target="_blank" href="https://wa.me/917986297302?text=${msg}"><i class="fab fa-whatsapp"></i> WhatsApp</a></td>
        `;
        table.appendChild(tr);
      });

      block.appendChild(table);
      container.appendChild(block);
    });
  });
}

function groupBy(array, key) {
  return array.reduce((result, item) => {
    const value = item[key];
    if (!result[value]) result[value] = [];
    result[value].push(item);
    return result;
  }, {});
}


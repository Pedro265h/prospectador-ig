/**
 * Webhook para el Prospectador IG.
 * Pega esto en Extensiones > Apps Script de tu Google Sheet, y publícalo
 * como "Aplicación web" (acceso: cualquiera). La URL que te da va en el
 * secret SHEET_WEBHOOK_URL del agente.
 *
 * El agente manda: { "rows": [ {fecha, username, url, tipo, followers, motivo, mensaje, estado}, ... ] }
 */
function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Prospectos")
    || SpreadsheetApp.getActiveSpreadsheet().insertSheet("Prospectos");

  // Encabezados (una sola vez)
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Fecha", "Usuario", "Link", "Tipo", "Seguidores", "Por qué califica", "Mensaje sugerido", "Estado"]);
  }

  var data = JSON.parse(e.postData.contents);
  var rows = data.rows || [];
  rows.forEach(function (r) {
    sheet.appendRow([r.fecha, "@" + r.username, r.url, r.tipo, r.followers, r.motivo, r.mensaje, r.estado]);
  });

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, added: rows.length }))
    .setMimeType(ContentService.MimeType.JSON);
}

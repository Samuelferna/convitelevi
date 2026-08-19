// Substitua o ID abaixo pelo ID real da pasta no Google Drive onde as fotos dos presentes serão salvas.
const FOLDER_ID = 'COLOQUE_AQUI_O_ID_DA_PASTA_DO_DRIVE'; 

// A Planilha principal ligada ao script. Assumimos que o script está vinculado à planilha.
// Abas esperadas: "RSVP" e "Presentes"

const SCRIPT_PROP = PropertiesService.getScriptProperties();

function setup() {
  const doc = SpreadsheetApp.getActiveSpreadsheet();
  SCRIPT_PROP.setProperty("key", doc.getId());
  
  if (!doc.getSheetByName("RSVP")) {
    const sheet = doc.insertSheet("RSVP");
    sheet.appendRow(["Timestamp", "Nome", "WhatsApp", "Adultos", "Crianças"]);
  }
  
  if (!doc.getSheetByName("Presentes")) {
    const sheet = doc.insertSheet("Presentes");
    sheet.appendRow(["ID", "Nome do Presente", "Link Loja", "URL Imagem", "Status", "Reservado Por"]);
  }
}

function doOptions(e) {
  return handleCORS();
}

function doGet(e) {
  const doc = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = doc.getSheetByName('Presentes');
  
  if (!sheet) {
    return respondJSON({ error: "Aba 'Presentes' não encontrada." }, 404);
  }

  const rows = sheet.getDataRange().getValues();
  const data = [];
  
  // O primeiro índice é o cabeçalho
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    data.push({
      id: row[0],
      nome: row[1],
      link: row[2],
      imagem: row[3],
      status: row[4], // 'Disponível' ou 'Reservado'
      reservadoPor: row[5]
    });
  }

  return respondJSON({ success: true, presentes: data });
}

function doPost(e) {
  try {
    let payload = {};
    if (e.postData && e.postData.contents) {
      payload = JSON.parse(e.postData.contents);
    }
    
    const action = payload.action;

    if (action === 'rsvp') {
      return handleRSVP(payload.data);
    } else if (action === 'reserve_gift') {
      return handleReserveGift(payload.data);
    } else if (action === 'add_gift') {
      return handleAddGift(payload.data);
    } else {
      return respondJSON({ error: "Action not found" }, 400);
    }
  } catch (error) {
    return respondJSON({ error: error.toString() }, 500);
  }
}

function handleRSVP(data) {
  const doc = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = doc.getSheetByName('RSVP');
  if(!sheet) sheet = doc.insertSheet('RSVP');
  
  const timestamp = new Date();
  sheet.appendRow([
    timestamp,
    data.nome,
    data.whatsapp,
    data.adultos,
    data.criancas
  ]);
  
  return respondJSON({ success: true, message: 'RSVP salvo com sucesso' });
}

function handleReserveGift(data) {
  const doc = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = doc.getSheetByName('Presentes');
  
  if (!sheet) return respondJSON({ error: "Aba 'Presentes' não encontrada" }, 404);
  
  const rows = sheet.getDataRange().getValues();
  // find row by ID
  let targetRowIndex = -1;
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(data.id)) {
      targetRowIndex = i + 1; // getValues is 0-indexed, Sheet is 1-indexed
      break;
    }
  }
  
  if (targetRowIndex === -1) {
    return respondJSON({ error: "Presente não encontrado" }, 404);
  }
  
  // Update status (col E) and Reservado Por (col F)
  sheet.getRange(targetRowIndex, 5).setValue('Reservado');
  sheet.getRange(targetRowIndex, 6).setValue(data.nome);
  
  return respondJSON({ success: true, message: 'Presente reservado com sucesso' });
}

function handleAddGift(data) {
  try {
    const folderId = FOLDER_ID; // Must be set above
    let folder;
    try {
      folder = DriveApp.getFolderById(folderId);
    } catch(err) {
      return respondJSON({ error: "Pasta do Drive não encontrada. Verifique o FOLDER_ID no código." }, 500);
    }

    // Decode Base64 string
    const base64Data = data.imageBase64.split(',')[1]; // remove data:image/png;base64, if present
    const decodedFile = Utilities.base64Decode(base64Data);
    
    // Create Blob
    let mimeType = data.mimeType || 'image/png';
    const blob = Utilities.newBlob(decodedFile, mimeType, data.imageName || 'presente.png');
    
    // Create file in Drive
    const file = folder.createFile(blob);
    
    // Set sharing permission to Public
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    // Get direct URL
    const fileId = file.getId();
    const imageUrl = `https://drive.google.com/uc?id=${fileId}`;
    
    // Save to Sheet
    const doc = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = doc.getSheetByName('Presentes');
    if (!sheet) {
      sheet = doc.insertSheet('Presentes');
      sheet.appendRow(["ID", "Nome do Presente", "Link Loja", "URL Imagem", "Status", "Reservado Por"]);
    }
    
    const giftId = Utilities.getUuid();
    
    sheet.appendRow([
      giftId,
      data.nome,
      data.link,
      imageUrl,
      'Disponível',
      ''
    ]);
    
    return respondJSON({ success: true, message: 'Presente adicionado com sucesso', imageUrl: imageUrl });
  } catch (err) {
    return respondJSON({ error: err.toString() }, 500);
  }
}

// Helpers
function handleCORS() {
  const output = ContentService.createTextOutput();
  output.setMimeType(ContentService.MimeType.TEXT);
  return output;
}

function respondJSON(responseObject, code = 200) {
  return ContentService
    .createTextOutput(JSON.stringify(responseObject))
    .setMimeType(ContentService.MimeType.JSON);
}

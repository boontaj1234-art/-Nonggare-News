/**
 * Google Apps Script for PR News Management System
 * URL: https://script.google.com/macros/s/AKfycbzwBTqQa29W_ZPflzH3i2MGT6bNwRCE4vZaAtoHbmOe3nTDhq7iJPOxtARJWB7UIpFNFA/exec
 */

const SPREADSHEET_ID = '1pqsx5XBXXpdIRGasbQqCZFaijozccY7TFyjAAKwMJEs';
const ROOT_FOLDER_ID = '1oXGNzc2dUCEwYmzwazItkc_ksS6GnDXK';

function doGet(e) {
  const action = e.parameter.action;
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  
  if (action === 'getNews') {
    const allNews = [];
    const sheets = ss.getSheets();
    
    sheets.forEach(sheet => {
      const name = sheet.getName();
      // Only process sheets that match MM-YYYY pattern (e.g., 03-2569) or the old 'News' sheet
      if (name.match(/^\d{2}-\d{4}$/) || name === 'News') {
        const data = sheet.getDataRange().getValues();
        if (data.length > 1) {
          const headers = data[0];
          const rows = data.slice(1);
          
          rows.forEach(row => {
            const obj = {};
            headers.forEach((header, i) => {
              obj[header] = row[i];
            });
            allNews.push(obj);
          });
        }
      }
    });
    
    // Sort by newsDate descending
    allNews.sort((a, b) => new Date(b.newsDate) - new Date(a.newsDate));
    
    return ContentService.createTextOutput(JSON.stringify({ status: 'success', data: allNews }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  
  if (action === 'login') {
    const password = e.parameter.password;
    const accountSheet = ss.getSheetByName('Account');
    if (!accountSheet) return errorResponse('Account sheet not found');
    
    const accounts = accountSheet.getDataRange().getValues().slice(1);
    const isValid = accounts.some(row => row[1].toString() === password.toString());
    
    return ContentService.createTextOutput(JSON.stringify({ status: isValid ? 'success' : 'error' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'delete') {
    const id = e.parameter.id;
    const result = deleteNewsById(id);
    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function deleteNewsById(id) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheets = ss.getSheets();
  
  for (let s = 0; s < sheets.length; s++) {
    const sheet = sheets[s];
    const name = sheet.getName();
    if (name.match(/^\d{2}-\d{4}$/) || name === 'News') {
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (data[i][0].toString() === id.toString()) {
          // Collect all image URLs (main + additional)
          const imageUrls = [data[i][4], data[i][8], data[i][9], data[i][10], data[i][11], data[i][12]];
          
          imageUrls.forEach(url => {
            if (url && url.includes('/d/')) {
              try {
                const fileId = url.split('/d/')[1].split('/')[0];
                DriveApp.getFileById(fileId).setTrashed(true);
              } catch (e) {
                console.error('Error deleting file:', e);
              }
            }
          });
          
          sheet.deleteRow(i + 1);
          return { status: 'success' };
        }
      }
    }
  }
  return { status: 'error', message: 'ID not found' };
}

function doPost(e) {
  try {
    const params = JSON.parse(e.postData.contents);
    const action = params.action;
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    
    if (action === 'saveNews') {
      const isEditing = !!params.id;
      const id = params.id || Utilities.getUuid();
      const docNumber = params.docNumber;
      const newsDate = params.newsDate;
      const title = params.title;
      const details = params.details;
      const reporter = params.reporter;
      const imageBase64 = params.image;
      const image1Base64 = params.image1;
      const image2Base64 = params.image2;
      const image3Base64 = params.image3;
      const image4Base64 = params.image4;
      const image5Base64 = params.image5;
      const imageName = params.imageName || title;
      
      // Determine target sheet name
      const dateObj = new Date(newsDate);
      const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
      const yearThai = dateObj.getFullYear() + 543;
      const targetSheetName = `${month}-${yearThai}`;
      
      let imageUrl = '';
      let additionalImageUrls = ['', '', '', '', ''];
      let oldImageUrls = ['', '', '', '', '', '']; // main, 1, 2, 3, 4, 5

      // If editing, find and remove old data from ANY sheet it might be in
      if (isEditing) {
        const sheets = ss.getSheets();
        for (let s = 0; s < sheets.length; s++) {
          const sObj = sheets[s];
          const sName = sObj.getName();
          if (sName.match(/^\d{2}-\d{4}$/) || sName === 'News') {
            const data = sObj.getDataRange().getValues();
            for (let i = 1; i < data.length; i++) {
              if (data[i][0].toString() === id.toString()) {
                oldImageUrls[0] = data[i][4]; // main
                oldImageUrls[1] = data[i][8] || '';
                oldImageUrls[2] = data[i][9] || '';
                oldImageUrls[3] = data[i][10] || '';
                oldImageUrls[4] = data[i][11] || '';
                oldImageUrls[5] = data[i][12] || '';
                
                // Delete old images if new ones are uploaded
                const newImages = [imageBase64, image1Base64, image2Base64, image3Base64, image4Base64, image5Base64];
                newImages.forEach((newImg, idx) => {
                  if (newImg && oldImageUrls[idx] && oldImageUrls[idx].includes('/d/')) {
                    try {
                      const fileId = oldImageUrls[idx].split('/d/')[1].split('/')[0];
                      DriveApp.getFileById(fileId).setTrashed(true);
                    } catch (e) {}
                  }
                });
                
                sObj.deleteRow(i + 1);
                break;
              }
            }
          }
        }
      }
      
      // Handle Image Uploads
      const folderName = targetSheetName;
      const rootFolder = DriveApp.getFolderById(ROOT_FOLDER_ID);
      let targetFolder;
      const subFolders = rootFolder.getFoldersByName(folderName);
      if (subFolders.hasNext()) {
        targetFolder = subFolders.next();
      } else {
        targetFolder = rootFolder.createFolder(folderName);
      }

      // Helper to upload
      const uploadImage = (base64, name) => {
        if (!base64) return '';
        const contentType = base64.substring(base64.indexOf(":") + 1, base64.indexOf(";"));
        const bytes = Utilities.base64Decode(base64.split(",")[1]);
        const blob = Utilities.newBlob(bytes, contentType, name);
        const file = targetFolder.createFile(blob);
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        return `https://lh3.googleusercontent.com/d/${file.getId()}`;
      };

      imageUrl = imageBase64 ? uploadImage(imageBase64, imageName) : oldImageUrls[0];
      additionalImageUrls[0] = image1Base64 ? uploadImage(image1Base64, imageName + "_1") : oldImageUrls[1];
      additionalImageUrls[1] = image2Base64 ? uploadImage(image2Base64, imageName + "_2") : oldImageUrls[2];
      additionalImageUrls[2] = image3Base64 ? uploadImage(image3Base64, imageName + "_3") : oldImageUrls[3];
      additionalImageUrls[3] = image4Base64 ? uploadImage(image4Base64, imageName + "_4") : oldImageUrls[4];
      additionalImageUrls[4] = image5Base64 ? uploadImage(image5Base64, imageName + "_5") : oldImageUrls[5];
      
      const rowData = [
        id,
        docNumber,
        newsDate,
        title,
        imageUrl,
        details,
        reporter,
        new Date().toISOString(),
        additionalImageUrls[0],
        additionalImageUrls[1],
        additionalImageUrls[2],
        additionalImageUrls[3],
        additionalImageUrls[4]
      ];
      
      // Get or Create Target Sheet
      const headers = ['id', 'docNumber', 'newsDate', 'title', 'imageUrl', 'details', 'reporter', 'createdAt', 'image1', 'image2', 'image3', 'image4', 'image5'];
      let sheet = ss.getSheetByName(targetSheetName);
      if (!sheet) {
        sheet = ss.insertSheet(targetSheetName);
        sheet.appendRow(headers);
      } else if (sheet.getLastRow() === 0) {
        sheet.appendRow(headers);
      }
      
      sheet.appendRow(rowData);
      
      return ContentService.createTextOutput(JSON.stringify({ status: 'success', id: id }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  } catch (err) {
    return errorResponse(err.toString());
  }
}

function errorResponse(msg) {
  return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: msg }))
    .setMimeType(ContentService.MimeType.JSON);
}

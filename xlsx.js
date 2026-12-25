/* ملف Excel من غير مكتبات، عشان يشتغل من غير نت */
(function (g) {
  'use strict';
  var T = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
  function crc(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var parts = [], dir = [], at = 0, enc = new TextEncoder();
    function rec(sig, f, extra) {
      var h = new DataView(new ArrayBuffer(sig === 0x04034b50 ? 30 : 46)), o = 0;
      function u16(v) { h.setUint16(o, v, true); o += 2; } function u32(v) { h.setUint32(o, v, true); o += 4; }
      u32(sig); if (sig !== 0x04034b50) u16(20);
      u16(20); u16(0x0800); u16(0); u16(0); u16(0x5A21); u32(f.crc); u32(f.b.length); u32(f.b.length); u16(f.n.length); u16(0);
      if (sig !== 0x04034b50) { u16(0); u16(0); u16(0); u32(0); u32(extra); }
      return new Uint8Array(h.buffer);
    }
    files.forEach(function (x) { var f = { n: enc.encode(x[0]), b: enc.encode(x[1]) }; f.crc = crc(f.b); var h = rec(0x04034b50, f); dir.push(rec(0x02014b50, f, at), f.n); parts.push(h, f.n, f.b); at += h.length + f.n.length + f.b.length; });
    var size = dir.reduce(function (s, x) { return s + x.length; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
    return new Blob(parts.concat(dir, [new Uint8Array(e.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function col(i) { return i < 26 ? String.fromCharCode(65 + i) : col(Math.floor(i / 26) - 1) + col(i % 26); }
  g.makeXlsx = function (title, heads, rows, widths) {
    function row(v, r, s) { return '<row r="' + r + '">' + v.map(function (x, i) { return '<c r="' + col(i) + r + '" t="inlineStr" s="' + s + '"><is><t xml:space="preserve">' + esc(x) + '</t></is></c>'; }).join('') + '</row>'; }
    var X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/', S = M + 'spreadsheetml/2006/main', R = M + 'officeDocument/2006/relationships';
    var last = col(heads.length - 1) + (rows.length + 2);
    return zip([
      ['[Content_Types].xml', X + '<Types xmlns="' + M + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
      ['_rels/.rels', X + '<Relationships xmlns="' + M + 'package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', X + '<workbook xmlns="' + S + '" xmlns:r="' + R + '"><sheets><sheet name="التقرير" sheetId="1" r:id="rId1"/></sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', X + '<Relationships xmlns="' + M + 'package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="' + R + '/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', X + '<styleSheet xmlns="' + S + '"><fonts count="3"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="14"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF17324D"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf numFmtId="49" fontId="0" fillId="0" borderId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf><xf numFmtId="49" fontId="1" fillId="2" borderId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="49" fontId="2" fillId="0" borderId="0" applyFont="1" applyAlignment="1"><alignment horizontal="right"/></xf></cellXfs></styleSheet>'],
      ['xl/worksheets/sheet1.xml', X + '<worksheet xmlns="' + S + '"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' + row([title], 1, 2) + row(heads, 2, 1) + rows.map(function (r, i) { return row(r, i + 3, 0); }).join('') + '</sheetData><autoFilter ref="A2:' + last + '"/></worksheet>']
    ]);
  };
})(self);

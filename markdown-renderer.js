// Simple markdown renderer for email summaries

function renderTables(text) {
  // Split text into lines
  const lines = text.split('\n');
  let result = [];
  let inTable = false;
  let tableRows = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Check if this line looks like a table row (contains |)
    if (line.includes('|')) {
      const cells = line.split('|').map(cell => cell.trim()).filter(cell => cell !== '');

      // Check if next line is a separator (e.g., |---|---|)
      const nextLine = i + 1 < lines.length ? lines[i + 1].trim() : '';
      const isSeparator = /^\|?[\s\-:]+\|[\s\-:|]+\|?$/.test(line);
      const nextIsSeparator = /^\|?[\s\-:]+\|[\s\-:|]+\|?$/.test(nextLine);

      if (isSeparator) {
        // This is a separator line, skip it but mark we're in a table
        inTable = true;
        continue;
      }

      if (!inTable && nextIsSeparator) {
        // This is a header row
        inTable = true;
        tableRows.push('<thead><tr>' + cells.map(cell => `<th>${cell}</th>`).join('') + '</tr></thead>');
      } else if (inTable) {
        // This is a data row
        if (tableRows.length === 1) {
          // First data row after header, add tbody opening
          tableRows.push('<tbody>');
        }
        tableRows.push('<tr>' + cells.map(cell => `<td>${cell}</td>`).join('') + '</tr>');
      } else {
        // Line with | but not a table (add it back)
        result.push(lines[i]);
      }
    } else {
      // Not a table row
      if (inTable && tableRows.length > 0) {
        // End of table - close tbody if needed and wrap in table
        if (tableRows[tableRows.length - 1] !== '</tbody>') {
          tableRows.push('</tbody>');
        }
        result.push('<table>' + tableRows.join('') + '</table>');
        tableRows = [];
        inTable = false;
      }
      result.push(lines[i]);
    }
  }

  // Handle case where table is at the end of text
  if (inTable && tableRows.length > 0) {
    if (tableRows[tableRows.length - 1] !== '</tbody>') {
      tableRows.push('</tbody>');
    }
    result.push('<table>' + tableRows.join('') + '</table>');
  }

  return result.join('\n');
}

function renderMarkdown(markdown) {
  if (!markdown) return '';

  let html = markdown;

  // Escape HTML to prevent XSS
  html = html.replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Headers
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

  // Bold
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__(.+?)__/g, '<strong>$1</strong>');

  // Italic
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  html = html.replace(/_(.+?)_/g, '<em>$1</em>');

  // Links
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>');

  // Tables (must be processed before line breaks)
  html = renderTables(html);

  // Horizontal rules
  html = html.replace(/^---$/gim, '<hr>');
  html = html.replace(/^\*\*\*$/gim, '<hr>');

  // Line breaks and paragraphs
  html = html.replace(/\n\n/g, '</p><p>');
  html = html.replace(/\n/g, '<br>');

  // Unordered lists
  html = html.replace(/^\s*[-*+]\s+(.*)$/gim, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

  // Wrap in paragraphs
  html = '<p>' + html + '</p>';

  // Clean up empty paragraphs
  html = html.replace(/<p><\/p>/g, '');
  html = html.replace(/<p>\s*<\/p>/g, '');

  // Fix nested lists
  html = html.replace(/<\/ul>\s*<ul>/g, '');
  html = html.replace(/<p><ul>/g, '<ul>');
  html = html.replace(/<\/ul><\/p>/g, '</ul>');

  // Fix headers in paragraphs
  html = html.replace(/<p>(<h[1-3]>.*?<\/h[1-3]>)<\/p>/g, '$1');

  return html;
}

// Export for use in content.js and popup.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { renderMarkdown };
}

// This script is injected programmatically, so it runs immediately.
(function() {
  if (document.getElementById('annotation-toolbar')) {
    return; // Already running
  }

  const overlay = document.createElement('div');
  overlay.className = 'screenshot-overlay';
  
  const toolbar = document.createElement('div');
  toolbar.id = 'annotation-toolbar';
  toolbar.className = 'annotation-tool';
  toolbar.innerHTML = `
    <button id="highlightBtn">Highlight Text</button>
    <button id="textBtn">Add Text Note</button>
    <button id="captureBtn" style="background: #28a745;">Capture & Done</button>
  `;
  
  document.body.appendChild(overlay);
  document.body.appendChild(toolbar);
  
  let isHighlighting = false;

  document.getElementById('highlightBtn').addEventListener('click', () => {
    isHighlighting = !isHighlighting;
    overlay.style.cursor = isHighlighting ? 'text' : 'crosshair';
  });
  
  document.getElementById('textBtn').addEventListener('click', (e) => {
    const text = prompt('Enter text annotation:');
    if (text) {
      const textElement = document.createElement('div');
      textElement.textContent = text;
      textElement.className = 'annotation-text-note';
      textElement.style.cssText = `
        position: absolute;
        top: ${e.clientY}px;
        left: ${e.clientX}px;
        background: yellow;
        padding: 5px;
        border: 1px solid black;
        z-index: 10002;
        cursor: move;
      `;
      makeDraggable(textElement);
      document.body.appendChild(textElement);
    }
  });
  
  document.getElementById('captureBtn').addEventListener('click', () => {
    toolbar.style.display = 'none'; // Hide toolbar from screenshot
    overlay.style.display = 'none'; // Hide overlay

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        chrome.runtime.sendMessage({ action: 'captureAnnotatedTab' }, () => {
          document.removeEventListener('mouseup', handleHighlightSelection);
          overlay.remove();
          toolbar.remove();
          document.querySelectorAll('.annotation-text-note').forEach(el => el.remove());
        });
      });
    });
  });

  function handleHighlightSelection() {
    if (!isHighlighting) return;
    const selection = window.getSelection();
    if (!selection || !selection.toString().trim() || selection.rangeCount === 0) return;
    try {
      const range = selection.getRangeAt(0);
      const span = document.createElement('span');
      span.className = 'highlight';
      range.surroundContents(span);
      selection.removeAllRanges();
    } catch (err) {
      // surroundContents throws if selection crosses element boundaries
      console.warn('Could not highlight cross-element selection:', err);
    }
  }

  document.addEventListener('mouseup', handleHighlightSelection);

  function makeDraggable(element) {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
    element.onmousedown = dragMouseDown;

    function dragMouseDown(e) {
      e = e || window.event;
      e.preventDefault();
      pos3 = e.clientX;
      pos4 = e.clientY;
      document.onmouseup = closeDragElement;
      document.onmousemove = elementDrag;
    }

    function elementDrag(e) {
      e = e || window.event;
      e.preventDefault();
      pos1 = pos3 - e.clientX;
      pos2 = pos4 - e.clientY;
      pos3 = e.clientX;
      pos4 = e.clientY;
      element.style.top = (element.offsetTop - pos2) + "px";
      element.style.left = (element.offsetLeft - pos1) + "px";
    }

    function closeDragElement() {
      document.onmouseup = null;
      document.onmousemove = null;
    }
  }
})();

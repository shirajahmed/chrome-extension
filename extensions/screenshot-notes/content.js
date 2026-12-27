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

    html2canvas(document.body, {
      x: window.scrollX,
      y: window.scrollY,
      width: window.innerWidth,
      height: window.innerHeight,
      useCORS: true
    }).then(canvas => {
      const dataUrl = canvas.toDataURL('image/png');
      chrome.runtime.sendMessage({ action: 'annotatedScreenshot', dataUrl: dataUrl });
      
      // Cleanup
      overlay.remove();
      toolbar.remove();
      document.querySelectorAll('.annotation-text-note').forEach(el => el.remove());
    });
  });
  
  document.addEventListener('mouseup', () => {
    if (isHighlighting) {
      const selection = window.getSelection();
      if (selection.toString()) {
        const range = selection.getRangeAt(0);
        const span = document.createElement('span');
        span.className = 'highlight';
        range.surroundContents(span);
        selection.removeAllRanges();
      }
    }
  }, { once: true }); // Use once to avoid multiple highlights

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

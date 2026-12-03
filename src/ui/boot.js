export function showBootError(error) {
  const boot = document.querySelector('#boot');
  if (boot) {
    boot.classList.remove('done');
    const inner = boot.querySelector('.boot__inner');
    if (inner) {
      inner.innerHTML = `
        <div class="boot__title">Christmas <em>Tree</em></div>
        <div class="boot__line"></div>
        <div class="boot__error">场景未能点亮。<br/>请确认浏览器已开启 WebGL，并尝试刷新页面。</div>
      `;
    }
  }
  console.error(error);
}

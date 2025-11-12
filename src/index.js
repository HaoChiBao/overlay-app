const WIDTH = 420;
const HEIGHT = 50;

const CONTENT = document.querySelector('.content')
const test = document.querySelector('button')

const main = async () => {
    let t = false
    let timeout = null
    test.addEventListener('click', async () => {
        clearTimeout(timeout)
        if (t) {
            const res = await window.electronAPI.resizeWindow({width: 420, height: 300})
            
            CONTENT.style.width = '380px'
            timeout = setTimeout(()=>{
                CONTENT.style.width = '420px'
                CONTENT.style.height = '300px'
            }, 100)
            
        } else {
            CONTENT.style.width = '380px'
            CONTENT.style.height = '50px'
            
            timeout = setTimeout(async () => {
                CONTENT.style.width = '420px'
                const res = await window.electronAPI.resizeWindow({width: 420, height: 50})
            }, 200)

        }
        t = !t
    })
}

main()
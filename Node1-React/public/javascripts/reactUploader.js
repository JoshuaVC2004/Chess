import React from 'react';
import { createRoot } from 'react-dom/client';

function FileUploader() {
/* React provides a function called useState that 
  you can call from your component to let it “remember” things.
  Store the value of the uplpadStatus and message in state. For example,
  message stores the value and setMessage is a function that can be used to change the value. 
  '' is inital value for both message and uploadStatus 
  You can give them any names, but the convention is to write [something, setSomething]
*/  
  const [uploadStatus, setUploadStatus] = React.useState('');
  const [message, setMessage] = React.useState('');

  const uploadFile = async (formData) => {
    try {
      const response = await fetch('http://localhost:3000/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Network response was not ok');
      }

      const data = await response.text();
      setUploadStatus('Upload file succeeded');
      setMessage(data);
      
    } catch (error) {
      setUploadStatus('Upload file failed');
      setMessage('');
    }
  };

  /*
  JSX is stricter than HTML. You have to close tags like <br />. 
  Your component also can’t return multiple JSX tags. 
  You have to wrap them into a shared parent, like a <div>...</div> or an empty <>...</> wrapper:
  */
  return (
    <div>
      {/* React 19 allows passing an async function directly to the form's action prop */}
      <form action={uploadFile}>
        <input type="file" name="file_up" />
        <input type="submit" />
      </form>
      <div>{uploadStatus}</div>
      <div><h3>{message}</h3></div>
    </div>
  );
}
/*
React can ONLY receive plain text or JSON (server return plain text or JSON) and 
let React front-end handle the styling (<h3>, <br />, etc.) directly.
*/

const uploaderRoot = createRoot(document.getElementById('uploader'));
uploaderRoot.render(<FileUploader />);  // render(<Component />)

/*
render() is a method used to render React elements into the DOM. 
<FileUploader /> is a React component, and by passing it to the render() function, 
you're instructing React to render the FileUploader component into the DOM.

Notice that <FileUploader /> starts with a capital letter. 
That’s how you know it’s a React component. 
React component names must always start with a capital letter, while HTML tags must be lowercase.
*/


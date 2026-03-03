const express = require('express');
const app = express();

// Serve all files in current folder
app.use(express.static('./'));

app.listen(5000, () => {
    console.log('✅ Test server running at http://localhost:5000');
    console.log('📁 Open http://localhost:5000/test.html');
});
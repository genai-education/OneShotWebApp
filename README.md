# OneShot AI - Transform PRDs into Web Applications

OneShot AI is a 100% client-side web application that transforms Product Requirements Documents (PRDs) into fully functional HTML5/CSS/JavaScript web applications using AI. Built with privacy-first principles, all processing happens locally in your browser.

## Features

### 🚀 **Instant Prototyping**
- Upload a PRD and get a working web application in minutes
- Complete fidelity to your requirements and specifications
- Real, functional code - not just mockups

### 🔒 **Privacy-First Design**
- 100% client-side processing by default
- Your data never leaves your device
- Optional OpenAI API integration with user consent
- Encrypted local storage for sensitive data

### 🎨 **Modern Web Standards**
- Generates semantic HTML5, modern CSS3, and vanilla JavaScript
- Responsive design for mobile, tablet, and desktop
- Accessibility-compliant code (WCAG 2.1)
- Cross-browser compatibility

### 🛠 **Advanced Features**
- Interactive file tree and code editor
- Live preview with device emulation
- Sequential prompt engineering for optimal results
- Project persistence with IndexedDB
- Export to ZIP for easy deployment

## Getting Started

### Prerequisites
- Modern web browser (Chrome, Firefox, Safari, Edge)
- Optional: OpenAI API key for enhanced AI processing

### Installation
1. Clone or download this repository
2. Open `index.html` in your web browser
3. No server setup required - runs entirely in the browser!

### Usage

#### 1. Upload Your PRD
- Drag and drop a Markdown (.md) or text (.txt) file
- Or click "Browse Files" to select your PRD

#### 2. Review Parsed Content
- View the generated document outline
- Check extracted features and requirements
- Edit content if needed

#### 3. Configure AI Settings (Optional)
- Click "Settings" to add your OpenAI API key
- Choose your preferred AI model
- Test the connection

#### 4. Generate Your Application
- Click "Generate App" to start the process
- Watch the sequential generation steps
- View real-time progress and logs

#### 5. Preview and Download
- Test your application in the live preview
- Switch between desktop, tablet, and mobile views
- Download individual files or the complete project as ZIP

## Architecture

### Client-Side Components
- **File Handler**: Drag-and-drop upload and validation
- **Markdown Parser**: PRD parsing and feature extraction
- **AI Integration**: OpenAI API communication with retry logic
- **Code Generator**: Sequential file generation with context awareness
- **Preview Manager**: Live preview with device emulation
- **Storage Manager**: IndexedDB persistence with encryption

### Security Features
- Content Security Policy (CSP) enforcement
- Input sanitization and validation
- Sandboxed preview environment
- Encrypted API key storage
- No external dependencies by default

## File Structure

```
OneShot AI/
├── index.html              # Main application HTML
├── styles/
│   ├── main.css            # Core styles and design tokens
│   ├── components.css      # UI component styles
│   └── responsive.css      # Responsive design rules
├── js/
│   ├── utils/
│   │   ├── constants.js    # Application constants
│   │   ├── helpers.js      # Utility functions
│   │   └── storage.js      # Data persistence
│   ├── modules/
│   │   ├── fileHandler.js  # File upload and processing
│   │   ├── markdownParser.js # PRD parsing and analysis
│   │   ├── aiIntegration.js # OpenAI API integration
│   │   ├── codeGenerator.js # Code generation logic
│   │   ├── previewManager.js # Live preview management
│   │   └── uiManager.js    # UI state management
│   └── app.js              # Main application entry point
├── sample-prd.md           # Example PRD for testing
└── README.md               # This file
```

## Configuration

### OpenAI API Setup
1. Get an API key from [OpenAI](https://platform.openai.com/api-keys)
2. Click "Settings" in the application
3. Enter your API key (it will be encrypted and stored locally)
4. Select your preferred model (GPT-5 is the default and recommended option)
5. Test the connection

### Available AI Models
- **GPT-5** (Default) - Latest model with superior reasoning and creativity
- **GPT-4** - Highly capable model for complex tasks
- **GPT-4 Turbo** - Faster GPT-4 with improved performance
- **GPT-3.5 Turbo** - Fast and efficient for most tasks

### Customization
- Modify `js/utils/constants.js` for configuration changes
- Update CSS custom properties in `styles/main.css` for theming
- Extend prompt templates in constants for different generation styles

## Browser Compatibility

### Supported Browsers
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

### Required Features
- ES6 Modules
- Fetch API
- IndexedDB
- Web Crypto API
- File API
- Blob API

## Privacy and Security

### Data Handling
- All PRD content is processed locally
- No data is sent to external servers without explicit consent
- API keys are encrypted using Web Crypto API
- Projects are stored in browser's IndexedDB

### Security Measures
- Strict Content Security Policy
- Input sanitization and validation
- Sandboxed preview environment
- No eval() or unsafe dynamic code execution

## Contributing

We welcome contributions! Please see our contributing guidelines:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

### Development Setup
1. Clone the repository
2. Open `index.html` in your browser
3. Use browser dev tools for debugging
4. Test with various PRD formats

## Troubleshooting

### Common Issues

**File Upload Not Working**
- Check file size (max 10MB)
- Ensure file has .md or .txt extension
- Try refreshing the page

**Generation Fails**
- Verify OpenAI API key is correct
- Check internet connection
- Try with a smaller PRD file

**Preview Not Loading**
- Check browser console for errors
- Ensure generated HTML is valid
- Try refreshing the preview

### Browser Storage
- Clear browser data if experiencing issues
- Check available storage space
- Disable browser extensions that might interfere

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- Built with modern web standards and best practices
- Inspired by the need for rapid prototyping tools
- Thanks to the open-source community for inspiration and tools

## Support

For support, please:
1. Check this README and troubleshooting section
2. Review browser console for error messages
3. Create an issue on GitHub with detailed information

---

**OneShot AI** - Transform your ideas into working applications in one shot! 🚀

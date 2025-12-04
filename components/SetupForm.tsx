import React, { useState, ChangeEvent } from 'react';
import { Upload, FileText, Briefcase, ArrowRight, Loader2, UserCircle } from 'lucide-react';
import { InterviewContext } from '../types';

interface SetupFormProps {
  onStart: (context: InterviewContext) => void;
  isLoading: boolean;
}

const SetupForm: React.FC<SetupFormProps> = ({ onStart, isLoading }) => {
  const [jobDescription, setJobDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      // Basic validation
      const validTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
      if (!validTypes.includes(selectedFile.type)) {
        setError("Please upload a PDF or Image file.");
        setFile(null);
        return;
      }
      if (selectedFile.size > 10 * 1024 * 1024) { // 10MB limit
         setError("File size too large (max 10MB).");
         setFile(null);
         return;
      }
      
      setFile(selectedFile);
      setError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobDescription.trim() || !file) {
      setError("Please provide both a Job Description and a Resume.");
      return;
    }

    // Convert file to base64
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64String = result.split(',')[1];
      
      onStart({
        jobDescription,
        resumeFile: file,
        resumeBase64: base64String,
        resumeMimeType: file.type
      });
    };
    reader.onerror = () => {
      setError("Failed to read the file. Please try again.");
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-8 bg-white rounded-2xl shadow-xl border border-slate-100">
      <div className="mb-8 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-50 rounded-full mb-4">
             <UserCircle className="w-8 h-8 text-blue-600" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Setup Your Interview</h1>
        <p className="text-slate-500 max-w-md mx-auto">
          Meet <strong>Vikram</strong>, your AI Technical Interviewer. 
          <br />
          He will conduct a realistic voice-based interview in Indian English, assessing your fit for the role.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Job Description Section */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Briefcase className="w-4 h-4 text-blue-600" />
            Job Description (Role & Responsibilities)
          </label>
          <textarea
            className="w-full h-40 p-4 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none transition-all placeholder:text-slate-400"
            placeholder="Paste the LinkedIn job post or responsibilities here..."
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            disabled={isLoading}
          />
        </div>

        {/* Resume Upload Section */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <FileText className="w-4 h-4 text-blue-600" />
            Upload Candidate Resume
          </label>
          <div className="relative group">
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              disabled={isLoading}
            />
            <div className={`
              flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-xl transition-all duration-200
              ${file ? 'border-blue-500 bg-blue-50/50' : 'border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-slate-400'}
            `}>
              {file ? (
                <div className="text-center animate-in fade-in zoom-in duration-300">
                  <div className="w-12 h-12 bg-white rounded-lg shadow-sm border border-blue-100 flex items-center justify-center mx-auto mb-3">
                     <FileText className="w-6 h-6 text-blue-600" />
                  </div>
                  <p className="text-sm font-bold text-slate-900">{file.name}</p>
                  <p className="text-xs text-slate-500 mt-1">{(file.size / 1024).toFixed(1)} KB • Ready to upload</p>
                </div>
              ) : (
                <div className="text-center">
                  <div className="w-12 h-12 bg-white rounded-lg shadow-sm border border-slate-200 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                    <Upload className="w-6 h-6 text-slate-400 group-hover:text-slate-600" />
                  </div>
                  <p className="text-sm text-slate-600">
                    <span className="font-semibold text-blue-600">Click to upload resume</span>
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Supports PDF & Images (Max 10MB)</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="p-4 text-sm text-red-600 bg-red-50 rounded-xl border border-red-100 flex items-center gap-2">
             <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
             {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white py-4 px-6 rounded-xl font-bold transition-all disabled:opacity-70 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transform active:scale-[0.99]"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Vikram is analyzing your profile...
            </>
          ) : (
            <>
              Start Interview
              <ArrowRight className="w-5 h-5" />
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default SetupForm;

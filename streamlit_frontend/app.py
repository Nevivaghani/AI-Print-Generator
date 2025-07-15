import streamlit as st
import requests
import base64
from PIL import Image
from io import BytesIO

# Configuration
API_URL = "http://127.0.0.1:8000/image/generate-image/"  # Update with your FastAPI URL
st.set_page_config(page_title="T-Shirt Design Generator", layout="wide")

# Custom CSS for styling
st.markdown("""
    <style>
    .main {background-color: #f5f5f5;}
    .title {color: #4a4a4a; text-align: center;}
    .stButton>button {width: 100%; background-color: #4a4a4a; color: white;}
    .design-container {background-color: white; padding: 20px; border-radius: 10px; margin-bottom: 20px;}
    .design-title {font-weight: bold; text-align: center; margin-bottom: 10px;}
    </style>
    """, unsafe_allow_html=True)

# App Header
st.title("🎨 AI T-Shirt Design Generator")
st.markdown("Create unique t-shirt designs with the power of AI!")

# Input Form
with st.form("design_form"):
    col1, col2 = st.columns(2)
    
    with col1:
        theme = st.text_input("Design Theme (e.g., Space, Ocean, Cats)", 
                            placeholder="What's the main theme of your design?")
    
    with col2:
        prompt = st.text_area("Design Description", 
                             placeholder="Describe the design you want in detail...",
                             height=100)
    
    submit_button = st.form_submit_button("Generate Designs")

# Display Results
if submit_button:
    if not theme or not prompt:
        st.warning("Please fill in both theme and description fields!")
    else:
        with st.spinner("Generating your designs... This may take a moment."):
            try:
                # Call FastAPI backend
                response = requests.post(
                    API_URL,
                    data={
                        "theme": theme,
                        "prompt": prompt
                    }
                )
                
                if response.status_code == 200:
                    data = response.json()
                    images = data.get("images", [])
                    
                    if images:
                        st.success("Here are your generated designs!")
                        st.markdown("---")
                        
                        # Display images in a grid
                        cols = st.columns(2)
                        for idx, img_data in enumerate(images):
                            with cols[idx % 2]:
                                with st.container():
                                    st.markdown(f'<div class="design-container">'
                                               f'<div class="design-title">Design Option {idx + 1}</div>'
                                               f'<img src="{img_data}" style="width:100%; border-radius:5px;">'
                                               f'</div>', unsafe_allow_html=True)
                                    
                                    # Add download button
                                    img_bytes = base64.b64decode(img_data.split(",")[1])
                                    st.download_button(
                                        label="Download Design",
                                        data=img_bytes,
                                        file_name=f"tshirt_design_{idx+1}.png",
                                        mime="image/png",
                                        key=f"download_{idx}"
                                    )
                    else:
                        st.error("No designs were generated. Please try again with a different prompt.")
                else:
                    st.error(f"Error generating designs: {response.text}")
            
            except Exception as e:
                st.error(f"An error occurred: {str(e)}")

# Footer
st.markdown("---")
st.markdown("Powered by Gemini AI and FastAPI")
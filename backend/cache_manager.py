#!/usr/bin/env python3
"""
Whisper Model Cache Manager
Helps manage and inspect the Whisper model cache
"""

import os
import shutil
from pathlib import Path
import argparse

def get_cache_info():
    """Get information about the Whisper cache"""
    cache_dir = Path.home() / ".cache" / "whisper"
    
    if not cache_dir.exists():
        print("❌ Cache directory does not exist")
        print(f"Cache location: {cache_dir}")
        return
    
    print("🗄️  Whisper Model Cache Information")
    print("=" * 50)
    print(f"Cache directory: {cache_dir}")
    
    # Get all model files
    model_files = list(cache_dir.glob("*.pt"))
    
    if not model_files:
        print("📭 No cached models found")
        return
    
    total_size = 0
    print(f"\n📦 Cached Models ({len(model_files)}):")
    print("-" * 30)
    
    for model_file in sorted(model_files):
        size_mb = model_file.stat().st_size / (1024 * 1024)
        total_size += size_mb
        print(f"  • {model_file.stem:15} {size_mb:8.2f} MB")
    
    print("-" * 30)
    print(f"  Total: {total_size:8.2f} MB ({total_size/1024:.2f} GB)")

def clear_cache():
    """Clear the Whisper cache"""
    cache_dir = Path.home() / ".cache" / "whisper"
    
    if not cache_dir.exists():
        print("❌ Cache directory does not exist")
        return
    
    # Get size before deletion
    model_files = list(cache_dir.glob("*.pt"))
    total_size = sum(f.stat().st_size for f in model_files)
    total_size_mb = total_size / (1024 * 1024)
    
    print(f"🗑️  Clearing cache...")
    print(f"Will free: {total_size_mb:.2f} MB")
    
    try:
        shutil.rmtree(cache_dir)
        print(f"✅ Cache cleared successfully!")
        print(f"💾 Freed {total_size_mb:.2f} MB of space")
    except Exception as e:
        print(f"❌ Failed to clear cache: {e}")

def download_model(model_name):
    """Download a specific model"""
    import whisper
    
    print(f"⬇️  Downloading model '{model_name}'...")
    print("This may take a few minutes...")
    
    try:
        model = whisper.load_model(model_name)
        print(f"✅ Model '{model_name}' downloaded successfully!")
        
        # Get actual size
        model_path = whisper._MODELS[model_name]
        if os.path.exists(model_path):
            size_mb = os.path.getsize(model_path) / (1024 * 1024)
            print(f"📁 Model size: {size_mb:.2f} MB")
            print(f"📍 Location: {model_path}")
    except Exception as e:
        print(f"❌ Failed to download model: {e}")

def main():
    parser = argparse.ArgumentParser(description="Manage Whisper model cache")
    parser.add_argument("action", choices=["info", "clear", "download"], 
                       help="Action to perform")
    parser.add_argument("--model", "-m", 
                       help="Model name for download action")
    
    args = parser.parse_args()
    
    if args.action == "info":
        get_cache_info()
    elif args.action == "clear":
        confirm = input("Are you sure you want to clear the cache? (y/N): ")
        if confirm.lower() == 'y':
            clear_cache()
        else:
            print("❌ Cache clear cancelled")
    elif args.action == "download":
        if not args.model:
            print("❌ Please specify a model name with --model")
            print("Available models: tiny, base, small, medium, large, turbo")
            return
        download_model(args.model)

if __name__ == "__main__":
    main()

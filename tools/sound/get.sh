mkdir -p "dl/$1"; f="dl/$1/$(basename "$2" | sed 's/%20/_/g;s/%5B//g;s/%5D//g')"; curl -s -f -m 110 -C - -A "asset-fetch/1.0" -o "$f" "$2" || echo "lỗi $1 $2"
